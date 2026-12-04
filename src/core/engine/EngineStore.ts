import type { InputManager } from '../input/InputManager.ts';
import type { PipelineRuntime } from '../pipeline/PipelineRuntime.ts';
import type { Uniforms } from '../pipeline/Uniforms.ts';
import type { FrameScheduler } from '../time/FrameScheduler.ts';
import type { FrameInfo } from '../time/types.ts';

/**
 * Ce qu'un canvas monté possède réellement : son élément DOM, le gestionnaire d'entrées, le runtime
 * WebGL, le planificateur de frames et les uniforms. Les contrôleurs (View, Pointer, Clock,
 * Uniforms) vivent à côté et sont partagés avec le canvas.
 */
export interface Engine {
    readonly canvas: HTMLCanvasElement;
    readonly inputManager: InputManager;
    readonly runtime: PipelineRuntime;
    readonly uniforms: Uniforms;
    readonly scheduler: FrameScheduler;
    readonly subscribeFrame: (listener: (frame: FrameInfo) => void) => () => void;
}

/**
 * Point de rendez-vous entre le canvas, qui possède le moteur, et les contrôles, qui doivent
 * attendre qu'il existe. Le canvas publie son moteur au montage et le retire au démontage ; les
 * abonnés sont notifiés. `get` et `subscribe` ont une identité stable pour `useSyncExternalStore`.
 */
export class EngineStore {
    private engine: Engine | null = null;
    private readonly listeners = new Set<() => void>();

    readonly get = (): Engine | null => this.engine;

    readonly subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    publish(engine: Engine): void {
        if (this.engine === engine) {
            return;
        }
        this.engine = engine;
        this.notifyListeners();
    }

    clear(): void {
        if (this.engine === null) {
            return;
        }
        this.engine = null;
        this.notifyListeners();
    }

    private notifyListeners(): void {
        for (const listener of this.listeners) {
            listener();
        }
    }
}
