import { useEffect, useState } from 'react';

import { Fps } from '../../react/Fps.tsx';
import { useClock, useEngine } from '../../react/hooks.ts';
import { Readout } from './Readout.tsx';

const DEFAULT_TICK_RATE = 8;
const MIN_TICK_RATE = 1;
const MAX_TICK_RATE = 30;
const MIN_SPEED = 0.1;
const MAX_SPEED = 4;
const SPEED_STEP = 0.05;

/**
 * Optional presentation cadence: a local animation frame loop invalidates the scheduler on every
 * frame. Ticks still drive the tick pass, only the render frequency changes.
 */
function useSmoothFrames(enabled: boolean): void {
    const engine = useEngine();

    useEffect(() => {
        if (!enabled || !engine) {
            return;
        }

        let handle = 0;

        const loop = () => {
            engine.scheduler.invalidate();
            handle = globalThis.requestAnimationFrame(loop);
        };

        handle = globalThis.requestAnimationFrame(loop);

        return () => {
            globalThis.cancelAnimationFrame(handle);
        };
    }, [enabled, engine]);
}

/**
 * Controls of the speed lab: pause, manual step, tick interval, speed and the optional smooth
 * cadence. The pause label mirrors the clock because the clock is not observable.
 */
export function Controls() {
    const clock = useClock();
    const [paused, setPaused] = useState(false);
    const [tickRate, setTickRate] = useState(DEFAULT_TICK_RATE);
    const [speed, setSpeed] = useState(1);
    const [smooth, setSmooth] = useState(false);

    useSmoothFrames(smooth);

    function handleTogglePause(): void {
        setPaused(clock.togglePause());
    }

    function handleTickRateChange(rate: number): void {
        setTickRate(rate);
        clock.setTickInterval(1 / rate);
    }

    function handleSpeedChange(nextSpeed: number): void {
        setSpeed(nextSpeed);
        clock.setSpeed(nextSpeed);
    }

    return (
        <div
            style={{
                position: 'absolute',
                top: 12,
                left: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                minWidth: 280,
                padding: '10px 12px',
                borderRadius: 6,
                background: 'rgba(16, 17, 22, 0.72)',
                color: '#f3f4f6',
                fontFamily: 'system-ui, sans-serif',
                fontSize: 13,
            }}
        >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button type="button" onClick={handleTogglePause}>
                    {paused ? 'Resume' : 'Pause'}
                </button>
                <button type="button" onClick={() => clock.step()}>
                    Step
                </button>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                        type="checkbox"
                        checked={smooth}
                        onChange={(event) => setSmooth(event.currentTarget.checked)}
                    />
                    Smooth
                    <span
                        title="Render every animation frame. Ticks still drive the tick pass."
                        style={{ opacity: 0.7 }}
                    >
                        ?
                    </span>
                </label>
                <Fps style={{ alignSelf: 'center', opacity: 0.85 }} />
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>
                    Tick interval: {Math.round(1000 / tickRate)} ms ({tickRate}/s)
                </span>
                <input
                    type="range"
                    min={MIN_TICK_RATE}
                    max={MAX_TICK_RATE}
                    step={1}
                    value={tickRate}
                    onChange={(event) => handleTickRateChange(Number(event.currentTarget.value))}
                />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>Speed: {speed.toFixed(2)}x</span>
                <input
                    type="range"
                    min={MIN_SPEED}
                    max={MAX_SPEED}
                    step={SPEED_STEP}
                    value={speed}
                    onChange={(event) => handleSpeedChange(Number(event.currentTarget.value))}
                />
            </label>

            <Readout clock={clock} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, opacity: 0.75 }}>
                <span>
                    <span style={{ color: 'rgb(242, 128, 51)' }}>disk</span> = clock time
                </span>
                <span>
                    <span style={{ color: 'rgb(102, 191, 255)' }}>ring</span> = real time
                </span>
                <span>
                    <span style={{ color: 'rgb(89, 242, 166)' }}>tape</span> = ticks
                </span>
            </div>
        </div>
    );
}
