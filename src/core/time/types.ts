import type { Clock } from './Clock.ts';

export type FrameMode = 'continuous' | 'on-demand';

export interface ClockOptions {
    tickIntervalSeconds?: number;
    speed?: number;
    paused?: boolean;
}

export interface ClockStep {
    ticksDue: number;
    elapsedSeconds: number;
    tickCount: number;
}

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
    requestFrame?: (callback: FrameRequestCallback) => number;
    cancelFrame?: (handle: number) => void;
}
