import { CompiledPassProgram } from './CompiledPassProgram.ts';
import type { PassCadence, PassDescription, PipelineRuntimeOptions } from './types.ts';
import { Uniforms } from './Uniforms.ts';
import { assertValidPipelineDescription } from './validateDescription.ts';

interface CompiledPass {
    readonly cadence: PassCadence;
    readonly program: CompiledPassProgram;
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
        this.compilePasses(options.description.passes);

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

    render(ticksDue: number): void {
        if (this.disposed) {
            throw new Error('PipelineRuntime a été libéré et ne peut plus effectuer de rendu.');
        }

        this.gl.viewport(0, 0, this.gl.drawingBufferWidth, this.gl.drawingBufferHeight);
        this.gl.bindVertexArray(this.vertexArray);

        if (this.needsInit) {
            this.executeInitPasses();
            this.needsInit = false;
        }

        this.executeFrameAndTickPasses(ticksDue);
        this.gl.bindVertexArray(null);
    }

    dispose(): void {
        if (this.disposed) {
            return;
        }
        this.disposed = true;
        this.unsubscribeUniforms();
        this.releaseGpuResources();
    }

    private compilePasses(passes: readonly PassDescription[]): void {
        try {
            for (const pass of passes) {
                this.passes.push({
                    cadence: pass.cadence,
                    program: new CompiledPassProgram(this.gl, pass.id, pass.fragmentShader),
                });
            }
        } catch (error) {
            this.releaseGpuResources();
            throw error;
        }
    }

    private executeInitPasses(): void {
        for (const pass of this.passes) {
            if (pass.cadence === 'init') {
                pass.program.draw(this.uniforms);
            }
        }
    }

    private executeFrameAndTickPasses(ticksDue: number): void {
        for (const pass of this.passes) {
            if (pass.cadence === 'frame') {
                pass.program.draw(this.uniforms);
            } else if (pass.cadence === 'tick') {
                for (let tick = 0; tick < ticksDue; tick += 1) {
                    pass.program.draw(this.uniforms);
                }
            }
        }
    }

    private releaseGpuResources(): void {
        for (const pass of this.passes) {
            pass.program.dispose();
        }
        this.passes.length = 0;
        this.gl.deleteVertexArray(this.vertexArray);
    }
}
