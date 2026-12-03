import { useEffect, useRef, useState } from 'react';

import type { Engine } from '../core/engine/EngineStore.ts';
import { useEngine } from './hooks.ts';

export interface UseFpsOptions {
    /** Intervalle de mise à jour de l'état React, en ms. Par défaut 250. */
    readonly updateIntervalMs?: number;
    /** Lissage exponentiel (0..1, 1 = pas de lissage). Par défaut 0.1. */
    readonly smoothing?: number;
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
 * frame.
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

        return subscribeFps(engine, (nextFps, timestampMilliseconds) => {
            fpsRef.current = smoothFps(fpsRef.current, nextFps, smoothing);
            if (timestampMilliseconds - lastUpdateRef.current >= updateIntervalMs) {
                lastUpdateRef.current = timestampMilliseconds;
                setFps(Math.round(fpsRef.current));
            }
        });
    }, [engine, smoothing, updateIntervalMs]);

    return fps;
}
