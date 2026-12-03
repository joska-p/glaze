import { Clock } from './Clock.ts';
import type { ClockStep, FrameInfo, FrameMode, FrameSchedulerOptions } from './types.ts';

/** Temps figé quand la clock est désactivée (`null`) : aucun tick, pas de temps écoulé. */
const FROZEN_CLOCK_STEP: ClockStep = { ticksDue: 0, elapsedSeconds: 0, tickCount: 0 };

/**
 * Décide quand produire une frame (en mode continu ou à la demande via render gate). S'appuie sur
 * un planificateur d'animation (requestAnimationFrame par défaut) sans connaître le GPU. En mode
 * continu, rend tant que la clock avance ; une clock figée (pause, vitesse nulle ou `null`) ne
 * produit des frames que sur invalidation ou tick dû.
 */
export class FrameScheduler {
    readonly clock: Clock | null;
    private mode: FrameMode;
    private readonly onFrame: (frame: FrameInfo) => void;
    private readonly requestFrame: (callback: FrameRequestCallback) => number;
    private readonly cancelFrame: (handle: number) => void;
    private animationFrameHandle: number | null = null;
    private running = false;
    private dirty = true;
    private frameIndex = 0;
    private lastRenderTimestampMilliseconds: number | null = null;

    constructor(options: FrameSchedulerOptions) {
        this.mode = options.mode ?? 'continuous';
        // `undefined` crée la clock par défaut ; `null` la désactive explicitement (temps figé).
        this.clock = options.clock === undefined ? new Clock() : options.clock;
        this.onFrame = options.onFrame;
        this.requestFrame =
            options.requestFrame ?? ((callback) => globalThis.requestAnimationFrame(callback));
        this.cancelFrame =
            options.cancelFrame ?? ((handle) => globalThis.cancelAnimationFrame(handle));
    }

    get currentMode(): FrameMode {
        return this.mode;
    }

    get isRunning(): boolean {
        return this.running;
    }

    setMode(mode: FrameMode): void {
        this.mode = mode;
        if (mode === 'continuous') {
            this.dirty = true;
        }
    }

    /** Signale qu'une frame doit être produite au prochain passage. */
    invalidate(): void {
        this.dirty = true;
    }

    start(): void {
        if (this.running) {
            return;
        }
        this.running = true;
        this.dirty = true;
        this.scheduleNextFrame();
    }

    stop(): void {
        this.running = false;
        if (this.animationFrameHandle !== null) {
            this.cancelFrame(this.animationFrameHandle);
            this.animationFrameHandle = null;
        }
    }

    dispose(): void {
        this.stop();
    }

    private scheduleNextFrame(): void {
        this.animationFrameHandle = this.requestFrame(this.handleAnimationFrame);
    }

    private readonly handleAnimationFrame = (timestampMilliseconds: number): void => {
        this.animationFrameHandle = null;

        const clockStep = this.clock?.advance(timestampMilliseconds) ?? FROZEN_CLOCK_STEP;
        const timeIsFrozen = this.clock === null || !this.clock.isRunning;
        const shouldRender =
            this.dirty || clockStep.ticksDue > 0 || (this.mode === 'continuous' && !timeIsFrozen);

        if (shouldRender) {
            this.renderFrame(timestampMilliseconds, clockStep.elapsedSeconds, clockStep.ticksDue);
        } else if (timeIsFrozen) {
            // Aucune frame n'a été produite pendant que le temps était figé : oublier l'horodatage
            // évite de compter toute la pause comme delta de la première frame au redémarrage.
            this.lastRenderTimestampMilliseconds = null;
        }

        if (this.running) {
            this.scheduleNextFrame();
        }
    };

    private renderFrame(
        timestampMilliseconds: number,
        elapsedSeconds: number,
        ticksDue: number,
    ): void {
        const deltaSeconds = this.computeRenderDeltaSeconds(timestampMilliseconds);

        // Remis à zéro avant onFrame pour conserver une éventuelle invalidation déclenchée pendant le rendu.
        this.dirty = false;

        this.onFrame({
            timestampMilliseconds,
            deltaSeconds,
            elapsedSeconds,
            ticksDue,
            frameIndex: this.frameIndex,
        });

        this.frameIndex += 1;
    }

    private computeRenderDeltaSeconds(timestampMilliseconds: number): number {
        if (this.lastRenderTimestampMilliseconds === null) {
            this.lastRenderTimestampMilliseconds = timestampMilliseconds;
            return 0;
        }
        const deltaMilliseconds = Math.max(
            0,
            timestampMilliseconds - this.lastRenderTimestampMilliseconds,
        );
        this.lastRenderTimestampMilliseconds = timestampMilliseconds;
        return deltaMilliseconds / 1000;
    }
}
