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
