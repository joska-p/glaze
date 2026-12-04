import type { UniformValue } from './types.ts';
import type { Uniforms } from './Uniforms.ts';

// Triangle plein écran sans tampon de sommets : trois sommets couvrent [-1, 1]².
const FULLSCREEN_VERTEX_SHADER = `#version 300 es
void main() {
    vec2 position = vec2(
        float((gl_VertexID & 1) << 2) - 1.0,
        float((gl_VertexID & 2) << 1) - 1.0
    );
    gl_Position = vec4(position, 0.0, 1.0);
}
`;

interface ActiveUniform {
    readonly location: WebGLUniformLocation;
    readonly glType: number;
}

/** Association entre un uniform de type sampler et l'unité de texture déjà liée par le runtime. */
export interface SamplerBinding {
    readonly uniform: string;
    readonly unit: number;
}

function compileShader(
    gl: WebGL2RenderingContext,
    shaderType: number,
    source: string,
    passId: string,
): WebGLShader {
    const shader = gl.createShader(shaderType);
    if (!shader) {
        throw new Error(`Impossible de créer le shader pour la passe "${passId}".`);
    }

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(shader) ?? 'erreur inconnue';
        gl.deleteShader(shader);
        throw new Error(`Échec de compilation du shader (${passId}) : ${log}`);
    }

    return shader;
}

function linkProgram(
    gl: WebGL2RenderingContext,
    vertexShader: WebGLShader,
    fragmentShader: WebGLShader,
    passId: string,
): WebGLProgram {
    const program = gl.createProgram();
    if (!program) {
        throw new Error(`Impossible de créer le programme WebGL pour la passe "${passId}".`);
    }

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = gl.getProgramInfoLog(program) ?? 'erreur inconnue';
        gl.deleteProgram(program);
        throw new Error(`Échec d'édition de liens du programme (${passId}) : ${log}`);
    }

    return program;
}

function collectActiveUniforms(
    gl: WebGL2RenderingContext,
    program: WebGLProgram,
): Map<string, ActiveUniform> {
    const activeUniforms = new Map<string, ActiveUniform>();
    const countValue = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    const uniformCount = typeof countValue === 'number' ? countValue : 0;

    for (let index = 0; index < uniformCount; index += 1) {
        const info = gl.getActiveUniform(program, index);
        if (!info) {
            continue;
        }
        const location = gl.getUniformLocation(program, info.name);
        if (!location) {
            continue;
        }
        activeUniforms.set(info.name, {
            location,
            glType: info.type,
        });
    }

    return activeUniforms;
}

function isIntegerGlType(gl: WebGL2RenderingContext, glType: number): boolean {
    return (
        glType === gl.INT ||
        glType === gl.INT_VEC2 ||
        glType === gl.INT_VEC3 ||
        glType === gl.INT_VEC4 ||
        glType === gl.BOOL
    );
}

function uploadUniformValue(
    gl: WebGL2RenderingContext,
    uniform: ActiveUniform,
    value: UniformValue,
): void {
    const { location, glType } = uniform;
    const isInteger = isIntegerGlType(gl, glType);

    if (typeof value === 'number') {
        if (isInteger) {
            gl.uniform1i(location, Math.trunc(value));
        } else {
            gl.uniform1f(location, value);
        }
        return;
    }

    switch (value.length) {
        case 2: {
            if (isInteger) {
                gl.uniform2i(location, Math.trunc(value[0]), Math.trunc(value[1]));
            } else {
                gl.uniform2f(location, value[0], value[1]);
            }
            break;
        }
        case 3: {
            if (isInteger) {
                gl.uniform3i(
                    location,
                    Math.trunc(value[0]),
                    Math.trunc(value[1]),
                    Math.trunc(value[2]),
                );
            } else {
                gl.uniform3f(location, value[0], value[1], value[2]);
            }
            break;
        }
        case 4: {
            if (isInteger) {
                gl.uniform4i(
                    location,
                    Math.trunc(value[0]),
                    Math.trunc(value[1]),
                    Math.trunc(value[2]),
                    Math.trunc(value[3]),
                );
            } else {
                gl.uniform4f(location, value[0], value[1], value[2], value[3]);
            }
            break;
        }
    }
}

/** Programme WebGL2 compilé pour une passe plein écran, avec mise en cache des uniforms actifs. */
export class CompiledPassProgram {
    private readonly gl: WebGL2RenderingContext;
    private readonly program: WebGLProgram;
    private readonly activeUniforms: Map<string, ActiveUniform>;

    constructor(gl: WebGL2RenderingContext, passId: string, fragmentShaderSource: string) {
        this.gl = gl;

        const vertexShader = compileShader(gl, gl.VERTEX_SHADER, FULLSCREEN_VERTEX_SHADER, passId);
        let fragmentShader: WebGLShader | null = null;

        try {
            fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource, passId);
            this.program = linkProgram(gl, vertexShader, fragmentShader, passId);
        } finally {
            gl.deleteShader(vertexShader);
            if (fragmentShader) {
                gl.deleteShader(fragmentShader);
            }
        }

        this.activeUniforms = collectActiveUniforms(gl, this.program);
    }

    draw(
        uniforms: Uniforms,
        environment: Record<string, UniformValue>,
        samplerBindings: readonly SamplerBinding[],
    ): void {
        this.gl.useProgram(this.program);

        for (const [name, value] of uniforms.entries()) {
            const target = this.activeUniforms.get(name);
            if (target) {
                uploadUniformValue(this.gl, target, value);
            }
        }

        for (const [name, value] of Object.entries(environment)) {
            const target = this.activeUniforms.get(name);
            if (target) {
                uploadUniformValue(this.gl, target, value);
            }
        }

        for (const binding of samplerBindings) {
            const target = this.activeUniforms.get(binding.uniform);
            if (target) {
                this.gl.uniform1i(target.location, binding.unit);
            }
        }

        this.gl.drawArrays(this.gl.TRIANGLES, 0, 3);
    }

    dispose(): void {
        this.gl.deleteProgram(this.program);
    }
}
