import type { Point2D, ViewChangeListener, ViewOptions } from './types.ts';

const DEFAULT_CENTER: Point2D = { x: 0, y: 0 };
const DEFAULT_ZOOM = 1;

/**
 * Contrôleur de vue 2D (center + zoom) créé hors du canvas et partagé entre l'interface et le
 * runtime (D-08, D-26). Ignore tout de WebGL et de React.
 */
export class View {
    private readonly initialCenter: Point2D;
    private readonly initialZoom: number;
    private readonly listeners = new Set<ViewChangeListener>();
    private currentCenter: Point2D;
    private currentZoom: number;

    constructor(options: ViewOptions = {}) {
        const center = options.center ?? DEFAULT_CENTER;
        const zoom = options.zoom ?? DEFAULT_ZOOM;
        if (zoom <= 0 || !Number.isFinite(zoom)) {
            throw new Error(`Le zoom initial doit être un nombre fini > 0 (reçu : ${zoom}).`);
        }

        this.initialCenter = { x: center.x, y: center.y };
        this.initialZoom = zoom;
        this.currentCenter = { x: center.x, y: center.y };
        this.currentZoom = zoom;
    }

    get center(): Point2D {
        return this.currentCenter;
    }

    get zoom(): number {
        return this.currentZoom;
    }

    /** Déplace le centre proportionnellement à 1 / zoom à partir d'un delta normalisé (D-26). */
    panBy(deltaNormalizedX: number, deltaNormalizedY: number): void {
        if (deltaNormalizedX === 0 && deltaNormalizedY === 0) {
            return;
        }
        this.currentCenter = {
            x: this.currentCenter.x + deltaNormalizedX / this.currentZoom,
            y: this.currentCenter.y + deltaNormalizedY / this.currentZoom,
        };
        this.notifyListeners();
    }

    /** Applique un zoom multiplicatif centré sur un point exprimé dans le repère D-27 (D-26). */
    zoomAt(factor: number, cursorScenePoint: Point2D): void {
        if (factor <= 0 || !Number.isFinite(factor) || factor === 1) {
            return;
        }
        const nextZoom = this.currentZoom * factor;
        if (!Number.isFinite(nextZoom) || nextZoom <= 0) {
            return;
        }

        // Maintient le point du monde sous le curseur immobile après le changement d'échelle.
        const scaleOffset = 1 / this.currentZoom - 1 / nextZoom;
        this.currentCenter = {
            x: this.currentCenter.x + cursorScenePoint.x * scaleOffset,
            y: this.currentCenter.y + cursorScenePoint.y * scaleOffset,
        };
        this.currentZoom = nextZoom;
        this.notifyListeners();
    }

    reset(): void {
        this.currentCenter = { x: this.initialCenter.x, y: this.initialCenter.y };
        this.currentZoom = this.initialZoom;
        this.notifyListeners();
    }

    subscribe(listener: ViewChangeListener): () => void {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }

    private notifyListeners(): void {
        for (const listener of this.listeners) {
            listener();
        }
    }
}
