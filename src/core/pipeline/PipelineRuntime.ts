import { CompiledPassProgram } from './CompiledPassProgram.ts';
import type { SamplerBinding } from './CompiledPassProgram.ts';
import { CompiledResource } from './CompiledResource.ts';
import type {
    PassCadence,
    PassDescription,
    PassRead,
    PassTarget,
    PipelineRuntimeOptions,
    ResourceDescription,
    UniformValue,
} from './types.ts';
import { Uniforms } from './Uniforms.ts';
import { assertValidPipelineDescription } from './validateDescription.ts';

interface CompiledPass {
    readonly cadence: PassCadence;
    readonly program: CompiledPassProgram;
    readonly reads: readonly PassRead[];
    readonly target: PassTarget;
    readonly samplerBindings: readonly SamplerBinding[];
}

function createVertexArray(gl: WebGL2RenderingContext): WebGLVertexArrayObject {
    const vertexArray = gl.createVertexArray();
    if (!vertexArray) {
        throw new Error('Impossible de créer le VertexArrayObject WebGL2.');
    }
    return vertexArray;
}

/**
 * Exécute une PipelineDescription sur un contexte WebGL2 en respectant l'ordre et la cadence des
 * passes (init, tick, frame).
 */
export class PipelineRuntime {
    readonly uniforms: Uniforms;
    private readonly gl: WebGL2RenderingContext;
    private readonly vertexArray: WebGLVertexArrayObject;
    private readonly passes: CompiledPass[] = [];
    private readonly resources = new Map<string, CompiledResource>();
    private readonly onInvalidate: (() => void) | undefined;
    private readonly unsubscribeUniforms: () => void;
    private needsInit = true;
    private disposed = false;

    constructor(options: PipelineRuntimeOptions) {
        assertValidPipelineDescription(options.description);

        this.gl = options.gl;
        this.uniforms = options.uniforms ?? new Uniforms();
        this.onInvalidate = options.onInvalidate;
        this.vertexArray = createVertexArray(this.gl);

        try {
            this.compileResources(options.description.resources ?? []);
            this.compilePasses(options.description.passes);
        } catch (error) {
            this.releaseGpuResources();
            throw error;
        }

        this.unsubscribeUniforms = this.uniforms.onChange(() => {
            this.onInvalidate?.();
        });
    }

    get isDisposed(): boolean {
        return this.disposed;
    }

    /** Réarme la cadence init pour la prochaine frame et demande un rendu. */
    reset(): void {
        if (this.disposed) {
            return;
        }
        this.needsInit = true;
        this.onInvalidate?.();
    }

    render(ticksDue: number, environment: Record<string, UniformValue> = {}): void {
        if (this.disposed) {
            throw new Error('PipelineRuntime a été libéré et ne peut plus effectuer de rendu.');
        }

        for (const name of Object.keys(environment)) {
            if (this.uniforms.get(name) !== undefined) {
                throw new Error(
                    `Uniform "${name}" is both in the Uniforms store and in the frame environment. ` +
                        'Frame values must come from frameUniforms, not from Uniforms.',
                );
            }
        }

        this.gl.bindVertexArray(this.vertexArray);

        if (this.needsInit) {
            this.executeInitPasses(environment);
            this.needsInit = false;
        }

        this.executeFrameAndTickPasses(ticksDue, environment);

        this.gl.bindVertexArray(null);
        this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
    }

    dispose(): void {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        this.unsubscribeUniforms();
        this.releaseGpuResources();
    }

    private compileResources(resources: readonly ResourceDescription[]): void {
        for (const resource of resources) {
            this.resources.set(resource.id, new CompiledResource(this.gl, resource));
        }
    }

    private compilePasses(passes: readonly PassDescription[]): void {
        for (const pass of passes) {
            const reads = pass.reads ?? [];
            this.passes.push({
                cadence: pass.cadence,
                program: new CompiledPassProgram(this.gl, pass.id, pass.fragmentShader),
                reads,
                target: pass.target,
                samplerBindings: reads.map((read, unit) => ({ uniform: read.uniform, unit })),
            });
        }
    }

    private executeInitPasses(environment: Record<string, UniformValue>): void {
        for (const pass of this.passes) {
            if (pass.cadence === 'init') {
                this.executePass(pass, environment);
            }
        }
    }

    private executeFrameAndTickPasses(
        ticksDue: number,
        environment: Record<string, UniformValue>,
    ): void {
        for (const pass of this.passes) {
            if (pass.cadence === 'frame') {
                this.executePass(pass, environment);
            } else if (pass.cadence === 'tick') {
                for (let tick = 0; tick < ticksDue; tick += 1) {
                    this.executePass(pass, environment);
                }
            }
        }
    }

    private executePass(pass: CompiledPass, environment: Record<string, UniformValue>): void {
        const feedback = this.passReadsItsTarget(pass);

        this.bindTarget(pass.target, feedback);
        this.bindReadTextures(pass.reads);
        pass.program.draw(this.uniforms, environment, pass.samplerBindings);
        this.swapFeedback(pass.target, feedback);
    }

    private passReadsItsTarget(pass: CompiledPass): boolean {
        const target = pass.target;
        if (target === 'screen') {
            return false;
        }
        return pass.reads.some((read) => read.resource === target.resource);
    }

    private bindTarget(target: PassTarget, feedback: boolean): void {
        if (target === 'screen') {
            this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
            this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
            return;
        }

        const resource = this.requireResource(target.resource);
        this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, resource.targetFramebuffer(feedback));
        this.gl.viewport(0, 0, resource.width, resource.height);
    }

    private bindReadTextures(reads: readonly PassRead[]): void {
        for (const [unit, read] of reads.entries()) {
            const resource = this.requireResource(read.resource);
            this.gl.activeTexture(this.gl.TEXTURE0 + unit);
            this.gl.bindTexture(this.gl.TEXTURE_2D, resource.readingTexture);
        }
    }

    private swapFeedback(target: PassTarget, feedback: boolean): void {
        if (target === 'screen' || !feedback) {
            return;
        }
        this.requireResource(target.resource).swap();
    }

    private requireResource(id: string): CompiledResource {
        const resource = this.resources.get(id);
        if (!resource) {
            throw new Error(`Ressource inconnue : "${id}".`);
        }
        return resource;
    }

    private releaseGpuResources(): void {
        for (const pass of this.passes) {
            pass.program.dispose();
        }
        this.passes.length = 0;

        for (const resource of this.resources.values()) {
            resource.dispose();
        }
        this.resources.clear();

        this.gl.deleteVertexArray(this.vertexArray);
    }
}
