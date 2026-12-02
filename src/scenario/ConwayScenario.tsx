import { useRef, useState } from 'react';

import type { PipelineRuntime } from '../core/pipeline/PipelineRuntime.ts';
import type { PipelineDescription } from '../core/pipeline/types.ts';
import { Uniforms } from '../core/pipeline/Uniforms.ts';
import { Clock } from '../core/time/Clock.ts';
import { CameraControls } from '../react/CameraControls.tsx';
import { GlazeCanvas } from '../react/GlazeCanvas.tsx';
import { GlazeProvider } from '../react/GlazeProvider.tsx';
import { useClock } from '../react/hooks.ts';

const GRID_SIZE = 128;

// 8 ticks par seconde : assez lent pour suivre les générations à l'œil.
const TICK_INTERVAL_SECONDS = 1 / 8;

const SEED_FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 uGridSize;

out vec4 fragColor;

void main() {
    // R-pentomino : motif classique de Conway qui évolue longtemps avant de se stabiliser.
    vec2 pattern[5] = vec2[5](
        vec2(0.0, 0.0),
        vec2(1.0, 0.0),
        vec2(-1.0, 1.0),
        vec2(0.0, 1.0),
        vec2(0.0, 2.0)
    );

    vec2 origin = floor(0.5 * uGridSize);
    vec2 cell = floor(gl_FragCoord.xy) - origin;
    float alive = 0.0;

    for (int index = 0; index < 5; index++) {
        if (all(equal(cell, pattern[index]))) {
            alive = 1.0;
        }
    }

    fragColor = vec4(vec3(alive), 1.0);
}
`;

const BRUSH_FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D uState;
uniform vec2 uGridSize;
uniform vec2 uPointerPosition;
uniform vec2 uPointerPreviousPosition;
uniform float uPointerPressed;

out vec4 fragColor;

float distanceToSegment(vec2 point, vec2 start, vec2 end) {
    vec2 segment = end - start;
    float segmentLengthSquared = dot(segment, segment);
    float projection = segmentLengthSquared > 0.0
        ? clamp(dot(point - start, segment) / segmentLengthSquared, 0.0, 1.0)
        : 0.0;
    return length(point - (start + projection * segment));
}

void main() {
    ivec2 cell = ivec2(gl_FragCoord.xy);
    float alive = texelFetch(uState, cell, 0).r;

    // Le pinceau couvre le segment parcouru depuis la frame précédente : même à cadence lente,
    // le trait reste continu au lieu de laisser des trous entre deux positions.
    vec2 scene = 2.0 * gl_FragCoord.xy / uGridSize - 1.0;
    float brushRadius = 3.0 / uGridSize.x; // trois cellules de diametre
    bool paints =
        uPointerPressed > 0.5 &&
        distanceToSegment(scene, uPointerPreviousPosition, uPointerPosition) < brushRadius;

    fragColor = vec4(vec3(paints ? 1.0 : alive), 1.0);
}
`;

const STEP_FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D uState;
uniform vec2 uGridSize;

out vec4 fragColor;

float cellAt(vec2 offset) {
    vec2 coordinates = (gl_FragCoord.xy + offset) / uGridSize;
    return texture(uState, coordinates).r;
}

void main() {
    float neighbours =
        cellAt(vec2(-1.0, -1.0)) + cellAt(vec2(0.0, -1.0)) + cellAt(vec2(1.0, -1.0)) +
        cellAt(vec2(-1.0,  0.0)) +                              cellAt(vec2(1.0,  0.0)) +
        cellAt(vec2(-1.0,  1.0)) + cellAt(vec2(0.0,  1.0)) + cellAt(vec2(1.0,  1.0));

    bool alive = cellAt(vec2(0.0)) > 0.5;
    bool survives = alive && (abs(neighbours - 2.0) < 0.5 || abs(neighbours - 3.0) < 0.5);
    bool born = !alive && abs(neighbours - 3.0) < 0.5;
    float next = (survives || born) ? 1.0 : 0.0;

    fragColor = vec4(vec3(next), 1.0);
}
`;

const DISPLAY_FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform sampler2D uState;
uniform vec2 uResolution;
uniform vec2 uViewCenter;
uniform float uViewZoom;

out vec4 fragColor;

void main() {
    // La grille reste carrée et centrée : elle occupe [-1, 1] sur le plus petit côté de l'écran.
    // La view déplace et zoome la scène affichée (uViewCenter / uViewZoom).
    float halfScale = 0.5 * min(uResolution.x, uResolution.y);
    vec2 scene = (gl_FragCoord.xy - 0.5 * uResolution) / halfScale;
    vec2 world = uViewCenter + scene / uViewZoom;
    vec2 gridCoordinates = 0.5 * world + 0.5;

    bool inside =
        all(greaterThanEqual(gridCoordinates, vec2(0.0))) &&
        all(lessThanEqual(gridCoordinates, vec2(1.0)));

    ivec2 gridSize = textureSize(uState, 0);
    ivec2 cell = clamp(ivec2(gridCoordinates * vec2(gridSize)), ivec2(0), gridSize - 1);
    float alive = inside ? texelFetch(uState, cell, 0).r : 0.0;

    vec3 background = vec3(0.04, 0.05, 0.08);
    vec3 cellColor = vec3(0.55, 0.9, 0.75);
    fragColor = vec4(mix(background, cellColor, step(0.5, alive)), 1.0);
}
`;

const CONWAY_PIPELINE: PipelineDescription = {
    resources: [
        {
            id: 'state',
            width: GRID_SIZE,
            height: GRID_SIZE,
            wrap: 'repeat',
        },
    ],
    passes: [
        {
            id: 'seed',
            cadence: 'init',
            fragmentShader: SEED_FRAGMENT_SHADER,
            target: { resource: 'state' },
        },
        {
            id: 'brush',
            cadence: 'frame',
            fragmentShader: BRUSH_FRAGMENT_SHADER,
            reads: [{ uniform: 'uState', resource: 'state' }],
            target: { resource: 'state' },
        },
        {
            id: 'step',
            cadence: 'tick',
            fragmentShader: STEP_FRAGMENT_SHADER,
            reads: [{ uniform: 'uState', resource: 'state' }],
            target: { resource: 'state' },
        },
        {
            id: 'display',
            cadence: 'frame',
            fragmentShader: DISPLAY_FRAGMENT_SHADER,
            reads: [{ uniform: 'uState', resource: 'state' }],
            target: 'screen',
        },
    ],
};

function Controls({ onReset }: { onReset: () => void }) {
    const [paused, setPaused] = useState(false);
    const clock = useClock();

    function handleTogglePause(): void {
        setPaused(clock.togglePause());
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
            <button type="button" onClick={onReset}>
                Reset
            </button>
        </div>
    );
}

/** Scénario Conway minimal validant les cadences init/tick/frame et le ping-pong (D-17, D-40). */
export function ConwayScenario() {
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const runtimeRef = useRef<PipelineRuntime | null>(null);

    function handleReset(): void {
        runtimeRef.current?.reset();
    }

    return (
        <GlazeProvider
            clock={new Clock({ tickIntervalSeconds: TICK_INTERVAL_SECONDS })}
            uniforms={new Uniforms({ uGridSize: [GRID_SIZE, GRID_SIZE] })}
        >
            <main style={{ position: 'relative', height: '100vh', overflow: 'hidden' }}>
                <GlazeCanvas
                    pipeline={CONWAY_PIPELINE}
                    onError={(error) => setErrorMessage(error.message)}
                    onRuntimeReady={(runtime) => {
                        runtimeRef.current = runtime;
                    }}
                    style={{ display: 'block', width: '100%', height: '100%' }}
                    onBeforeFrame={() => {
                        console.log('render');
                    }}
                />
                <CameraControls enablePan={true} enableZoom={true} />
                <Controls onReset={handleReset} />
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
