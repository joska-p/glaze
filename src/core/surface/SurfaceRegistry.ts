import type { InputManager } from '../input/InputManager.ts';
import type { PipelineRuntime } from '../pipeline/PipelineRuntime.ts';
import type { FrameScheduler } from '../time/FrameScheduler.ts';

/**
 * Ce qu'un canvas possède réellement : son élément DOM, le gestionnaire d'entrées, le runtime WebGL
 * et le planificateur de frames. Les contrôleurs (View, Pointer, Clock, Uniforms) vivent à côté et
 * sont partagés avec la surface.
 */
export interface GlazeSurface {
    readonly canvas: HTMLCanvasElement;
    readonly inputManager: InputManager;
    readonly runtime: PipelineRuntime;
    readonly scheduler: FrameScheduler;
}

/**
 * Point de rendez-vous entre le canvas, qui possède la surface, et les contrôles, qui doivent
 * attendre qu'elle existe. Le canvas publie sa surface au montage et la retire au démontage ; les
 * abonnés sont notifiés. `get` et `subscribe` ont une identité stable pour `useSyncExternalStore`.
 */
export class SurfaceRegistry {
    private surface: GlazeSurface | null = null;
    private readonly listeners = new Set<() => void>();

    readonly get = (): GlazeSurface | null => this.surface;

    readonly subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    set(surface: GlazeSurface | null): void {
        if (this.surface === surface) {
            return;
        }
        this.surface = surface;
        for (const listener of this.listeners) {
            listener();
        }
    }
}
