import { useEffect, useRef, useState } from 'react';

import type { Engine } from '../core/engine/EngineStore.ts';
import { useEngine } from './hooks.ts';

export interface UseFpsOptions {
    /** Intervalle de mise à jour de l'état React, en ms. Par défaut 250. */
    readonly updateIntervalMs?: number;
    /** Lissage exponentiel (0..1, 1 = pas de lissage). Par défaut 0.1. */
    readonly smoothing?: number;
}

const IDLE_TIMEOUT_MIN_MS = 1000;
const IDLE_TIMEOUT_UPDATE_FACTOR = 4;

/** Au-delà de ce délai sans frame, le moteur est considéré à l'arrêt et le FPS retombe à zéro. */
function computeIdleTimeoutMs(updateIntervalMs: number): number {
    return Math.max(IDLE_TIMEOUT_MIN_MS, updateIntervalMs * IDLE_TIMEOUT_UPDATE_FACTOR);
}

function subscribeFps(
    engine: Engine,
    onSample: (fps: number, timestampMilliseconds: number) => void,
) {
    return engine.subscribeFrame((frame) => {
        if (frame.deltaSeconds > 0) {
            onSample(1 / frame.deltaSeconds, frame.timestampMilliseconds);
        }
    });
}

function smoothFps(previous: number, next: number, smoothing: number): number {
    if (previous === 0) {
        return next;
    }
    const clamped = Math.min(1, Math.max(0, smoothing));
    return previous * (1 - clamped) + next * clamped;
}

/**
 * FPS lissé du moteur le plus proche. S'abonne directement aux frames du moteur pour ne pas
 * dépendre de `onBeforeFrame`. La mise à jour React est throttlée pour éviter un re-render à chaque
 * frame. Sans frame pendant un moment (pause, rendu à la demande inactif), la valeur retombe à zéro
 * au lieu de rester figée sur la dernière mesure.
 */
export function useFps(options: UseFpsOptions = {}): number | null {
    const { updateIntervalMs = 250, smoothing = 0.1 } = options;
    const engine = useEngine();
    const [fps, setFps] = useState<number | null>(null);
    const fpsRef = useRef(0);
    const lastUpdateRef = useRef(0);

    useEffect(() => {
        if (!engine) {
            setFps(null);
            fpsRef.current = 0;
            lastUpdateRef.current = 0;
            return;
        }

        let idleTimeout: ReturnType<typeof setTimeout> | null = null;

        function clearIdleTimeout(): void {
            if (idleTimeout !== null) {
                clearTimeout(idleTimeout);
                idleTimeout = null;
            }
        }

        function scheduleIdleTimeout(): void {
            clearIdleTimeout();
            idleTimeout = setTimeout(() => {
                idleTimeout = null;
                fpsRef.current = 0;
                setFps(0);
            }, computeIdleTimeoutMs(updateIntervalMs));
        }

        const unsubscribe = subscribeFps(engine, (nextFps, timestampMilliseconds) => {
            fpsRef.current = smoothFps(fpsRef.current, nextFps, smoothing);
            if (timestampMilliseconds - lastUpdateRef.current >= updateIntervalMs) {
                lastUpdateRef.current = timestampMilliseconds;
                setFps(Math.round(fpsRef.current));
            }
            scheduleIdleTimeout();
        });

        return () => {
            clearIdleTimeout();
            unsubscribe();
        };
    }, [engine, smoothing, updateIntervalMs]);

    return fps;
}
