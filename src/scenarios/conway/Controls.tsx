import { useState } from 'react';

import { useClock, useSurface } from '../../react/hooks.ts';

export function Controls() {
    const [paused, setPaused] = useState(false);
    const clock = useClock();
    const surface = useSurface();

    function handleTogglePause(): void {
        setPaused(clock.togglePause());
    }

    function handleReset(): void {
        surface?.runtime.reset();
    }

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
        </div>
    );
}
