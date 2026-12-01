export interface Point2D {
    readonly x: number;
    readonly y: number;
}

export interface ViewportSize {
    readonly width: number;
    readonly height: number;
}

export interface ViewOptions {
    readonly center?: Point2D;
    readonly zoom?: number;
}

export type ViewChangeListener = () => void;

export interface PanOptions {
    /** Bouton souris utilisé pour le pan (1 = bouton du milieu par défaut, D-25). */
    readonly button?: number;
}

export interface ZoomOptions {
    /** Facteur multiplicatif appliqué à chaque cran de molette (> 1). */
    readonly zoomFactor?: number;
}
