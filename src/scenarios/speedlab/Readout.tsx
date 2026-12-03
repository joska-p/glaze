import { useEffect, useState } from 'react';

import type { Uniforms } from '../../core/pipeline/Uniforms.ts';
import type { Clock } from '../../core/time/Clock.ts';
import { useEngine, useUniforms } from '../../react/hooks.ts';

// The React state is refreshed far less often than frames arrive: the readout is a debug panel.
const UPDATE_INTERVAL_MS = 100;

interface ReadoutProps {
    readonly clock: Clock;
}

interface Sample {
    readonly tickCount: number;
    readonly elapsedSeconds: number;
    readonly realElapsedSeconds: number;
}

function readSeconds(uniforms: Uniforms, name: string): number {
    const value = uniforms.get(name);
    return typeof value === 'number' ? value : 0;
}

/**
 * Numeric companion to the canvas: the tick count comes from the clock, the two times from the
 * uniforms the display pass reads, so the panel never invents a second source of truth.
 */
export function Readout({ clock }: ReadoutProps) {
    const engine = useEngine();
    const uniforms = useUniforms();
    const [sample, setSample] = useState<Sample>({
        tickCount: 0,
        elapsedSeconds: 0,
        realElapsedSeconds: 0,
    });

    useEffect(() => {
        if (!engine) {
            return;
        }

        let lastUpdateTimestamp = 0;

        const unsubscribe = engine.subscribeFrame((frame) => {
            if (frame.timestampMilliseconds - lastUpdateTimestamp < UPDATE_INTERVAL_MS) {
                return;
            }
            lastUpdateTimestamp = frame.timestampMilliseconds;
            setSample({
                tickCount: clock.tickCount,
                elapsedSeconds: readSeconds(uniforms, 'uElapsed'),
                realElapsedSeconds: readSeconds(uniforms, 'uRealElapsed'),
            });
        });

        return unsubscribe;
    }, [engine, clock, uniforms]);

    return (
        <div style={{ display: 'flex', gap: 14, fontFamily: 'ui-monospace, monospace' }}>
            <span>ticks {sample.tickCount}</span>
            <span>clock {sample.elapsedSeconds.toFixed(2)}s</span>
            <span>real {sample.realElapsedSeconds.toFixed(2)}s</span>
        </div>
    );
}
