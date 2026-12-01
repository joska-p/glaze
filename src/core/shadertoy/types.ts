import type { PipelineDescription } from '../pipeline/types.ts';
import type { Uniforms } from '../pipeline/Uniforms.ts';

export interface ShadertoyAdapterOptions {
    readonly fragmentShader: string;
    readonly uniforms?: Uniforms;
    readonly passId?: string;
}

export interface ShadertoyFrameInput {
    readonly width: number;
    readonly height: number;
    readonly elapsedSeconds: number;
    readonly deltaSeconds: number;
    readonly frameIndex: number;
    readonly now?: Date;
}

export interface ShadertoyAdapter {
    readonly description: PipelineDescription;
    readonly uniforms: Uniforms;
    updateFrame: (input: ShadertoyFrameInput) => void;
    reset: () => void;
}
