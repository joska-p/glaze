import { useRef, useState } from 'react';

import { createShadertoyAdapter } from '../core/shadertoy/adapter.ts';
import { Clock } from '../core/time/Clock.ts';
import { GlazeCanvas } from '../react/GlazeCanvas.tsx';
import { GlazeProvider } from '../react/GlazeProvider.tsx';
import type { GlazeFrameContext } from '../react/types.ts';

const DEFAULT_FRAGMENT_SHADER = `
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec3 color = 0.5 + 0.5 * cos(iTime + uv.xyx + vec3(0.0, 2.0, 4.0));
    fragColor = vec4(color, 1.0);
}
`;

/** Premier scénario Shadertoy minimal validant la façade <GlazeCanvas> (D-34, D-36). */
export function ShadertoyScenario() {
    const [paused, setPaused] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const clockRef = useRef<Clock | null>(null);
    if (!clockRef.current) {
        clockRef.current = new Clock();
    }

    const adapterRef = useRef<ReturnType<typeof createShadertoyAdapter> | null>(null);
    if (!adapterRef.current) {
        adapterRef.current = createShadertoyAdapter({
            fragmentShader: DEFAULT_FRAGMENT_SHADER,
        });
    }

    const clock = clockRef.current;
    const adapter = adapterRef.current;

    function handleBeforeFrame(context: GlazeFrameContext): void {
        adapter.updateFrame({
            width: context.width,
            height: context.height,
            elapsedSeconds: context.frame.elapsedSeconds,
            deltaSeconds: context.frame.deltaSeconds,
            frameIndex: context.frame.frameIndex,
        });
    }

    function handleTogglePause(): void {
        setPaused(clock.togglePause());
    }

    function handleReset(): void {
        clock.reset();
        adapter.reset();
    }

    return (
        <GlazeProvider clock={clock} uniforms={adapter.uniforms} pointer={null}>
            <main style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
                <GlazeCanvas
                    pipeline={adapter.description}
                    onBeforeFrame={handleBeforeFrame}
                    onError={(error) => setErrorMessage(error.message)}
                    style={{ display: 'block', width: '100%', height: '100%' }}
                />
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
                    <button type="button" onClick={handleReset}>
                        Réinitialiser
                    </button>
                </div>
                {errorMessage && (
                    <div
                        role="alert"
                        style={{
                            position: 'absolute',
                            bottom: 12,
                            left: 12,
                            padding: '8px 12px',
                            borderRadius: 6,
                            background: 'rgba(153, 27, 27, 0.9)',
                            color: '#fff',
                            fontFamily: 'monospace',
                            fontSize: 13,
                        }}
                    >
                        {errorMessage}
                    </div>
                )}
            </main>
        </GlazeProvider>
    );
}
