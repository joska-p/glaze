import type { Uniforms } from './Uniforms.ts';

export type PassCadence = 'init' | 'tick' | 'frame';

/** Description déclarative d'une passe de rendu, sans état ni référence WebGL. */
export interface PassDescription {
    readonly id: string;
    readonly cadence: PassCadence;
    readonly fragmentShader: string;
}

/** Graphe de passes décrit comme donnée pure. */
export interface PipelineDescription {
    readonly passes: readonly PassDescription[];
}

export type UniformValue =
    | number
    | readonly [number, number]
    | readonly [number, number, number]
    | readonly [number, number, number, number];

export type UniformChangeListener = () => void;

export interface PipelineRuntimeOptions {
    gl: WebGL2RenderingContext;
    description: PipelineDescription;
    uniforms?: Uniforms;
    onInvalidate?: () => void;
}
