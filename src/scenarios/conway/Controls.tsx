import { useEffect, useState } from 'react';

import { Fps } from '../../react/Fps.tsx';
import { useClock, useEngine } from '../../react/hooks.ts';

export function Controls() {
    const [paused, setPaused] = useState(true);
    const clock = useClock();
    const engine = useEngine();

    function handleTogglePause(): void {
        setPaused(clock.togglePause());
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
            <Fps style={{ alignSelf: 'center', opacity: 0.85 }} />
        </div>
    );
}
