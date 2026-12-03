import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';

import { Fps } from '../../react/Fps.tsx';
import { useClock, useEngine, useUniforms } from '../../react/hooks.ts';

export function Controls() {
    const [paused, setPaused] = useState(true);
    const [brushRadius, setBrushRadius] = useState(1.5);
    const clock = useClock();
    const engine = useEngine();
    const uniforms = useUniforms();

    function handleTogglePause(): void {
        setPaused(clock.togglePause());
    }

    function handleBrushRadiusChange(event: ChangeEvent<HTMLInputElement>): void {
        const value = parseFloat(event.target.value);
        setBrushRadius(value);
        uniforms.set('uBrushRadius', value);
    }

    function handleReset(): void {
        engine?.runtime.reset();
    }

    useEffect(() => {
        clock.pause();
    }, [clock]);

    return (
        <div
            style={{
                position: 'absolute',
                top: 12,
                left: 12,
                display: 'flex',
                gap: 8,
                padding: '6px 10px',
                borderRadius: 6,
                background: 'rgba(16, 17, 22, 0.72)',
                color: '#f3f4f6',
                fontFamily: 'system-ui, sans-serif',
                fontSize: 13,
            }}
        >
            <button type="button" onClick={handleTogglePause}>
                {paused ? 'Reprendre' : 'Pause'}
            </button>
            <button type="button" onClick={() => clock.step()}>
                Step
            </button>
            <button type="button" onClick={handleReset}>
                Reset
            </button>
            <label
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    color: '#cbd5e1',
                    whiteSpace: 'nowrap',
                }}
            >
                Pinceau ({brushRadius.toFixed(1)} cellules)
                <input
                    type="range"
                    min="0.1"
                    max="10"
                    step="0.1"
                    value={brushRadius}
                    onChange={handleBrushRadiusChange}
                    style={{ width: 110 }}
                />
            </label>
            <Fps style={{ alignSelf: 'center', opacity: 0.85 }} />
        </div>
    );
}
