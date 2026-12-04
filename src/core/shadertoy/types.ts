import type { FrameContext } from '../engine/types.ts';
import type { PipelineDescription, UniformValue } from '../pipeline/types.ts';

export interface ShadertoyAdapterOptions {
    readonly fragmentShader: string;
    readonly passId?: string;
}

export interface ShadertoyAdapter {
    readonly description: PipelineDescription;
    frameUniforms: (context: FrameContext) => Record<string, UniformValue>;
    reset: () => void;
}
