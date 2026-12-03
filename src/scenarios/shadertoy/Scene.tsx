import { useState } from 'react';

import type { ShadertoyAdapter, ShadertoyFrameInput } from '../../core/shadertoy/types.ts';
import { GlazeCanvas } from '../../react/GlazeCanvas.tsx';
import type { GlazeFrameContext } from '../../react/types.ts';

export const DEFAULT_FRAGMENT_SHADER = `
void mainImage(out vec4 fragColor, in vec2 fragCoord) {
    vec2 uv = fragCoord / iResolution.xy;
    vec3 color = 0.5 + 0.5 * cos(iTime + uv.xyx + vec3(0.0, 2.0, 4.0));
    fragColor = vec4(color, 1.0);
}
`;

interface SceneProps {
    adapter: ShadertoyAdapter;
}

export function Scene({ adapter }: SceneProps) {
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    function handleBeforeFrame(context: GlazeFrameContext): void {
        console.log('render');
        const input: ShadertoyFrameInput = {
            width: context.width,
            height: context.height,
            elapsedSeconds: context.frame.elapsedSeconds,
            deltaSeconds: context.frame.deltaSeconds,
            frameIndex: context.frame.frameIndex,
        };
        adapter.updateFrame(input);
    }

    return (
        <>
            <GlazeCanvas
                pipeline={adapter.description}
                onBeforeFrame={handleBeforeFrame}
                onError={(error) => setErrorMessage(error.message)}
                style={{ display: 'block', width: '100%', height: '100%' }}
            />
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
        </>
    );
}
