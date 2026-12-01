import { Clock } from './clock.ts';

export type FrameMode = 'continuous' | 'on-demand';

export interface FrameInfo {
    timestampMilliseconds: number;
    deltaSeconds: number;
    elapsedSeconds: number;
    ticksDue: number;
    frameIndex: number;
}

export interface FrameSchedulerOptions {
    mode?: FrameMode;
    clock?: Clock;
    onFrame: (frame: FrameInfo) => void;
}

/**
 * Décide quand produire une frame (en mode continu ou à la demande via render gate). S'appuie sur
 * requestAnimationFrame sans connaître le GPU.
 */
export class FrameScheduler {
    readonly clock: Clock;
    private mode: FrameMode;
    private readonly onFrame: (frame: FrameInfo) => void;
    private animationFrameHandle: number | null = null;
    private running = false;
    private dirty = true;
    private frameIndex = 0;
    private lastRenderTimestampMilliseconds: number | null = null;

    constructor(options: FrameSchedulerOptions) {
        this.mode = options.mode ?? 'continuous';
        this.clock = options.clock ?? new Clock();
        this.onFrame = options.onFrame;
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
            cancelAnimationFrame(this.animationFrameHandle);
            this.animationFrameHandle = null;
        }
    }

    dispose(): void {
        this.stop();
    }

    private scheduleNextFrame(): void {
        this.animationFrameHandle = requestAnimationFrame(this.handleAnimationFrame);
    }

    private readonly handleAnimationFrame = (timestampMilliseconds: number): void => {
        this.animationFrameHandle = null;

        const clockStep = this.clock.advance(timestampMilliseconds);
        const shouldRender = this.mode === 'continuous' || this.dirty || clockStep.ticksDue > 0;

        if (shouldRender) {
            this.renderFrame(timestampMilliseconds, clockStep.elapsedSeconds, clockStep.ticksDue);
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
