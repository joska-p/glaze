import type { PipelineDescription } from '../pipeline/types.ts';
import { Uniforms } from '../pipeline/Uniforms.ts';
import type { ShadertoyAdapter, ShadertoyAdapterOptions, ShadertoyFrameInput } from './types.ts';

const FRAME_RATE_WINDOW_SECONDS = 0.5;
const INITIAL_FRAME_RATE = 60;

function wrapShadertoyFragment(source: string): string {
    return `#version 300 es
precision highp float;

uniform vec3 iResolution;
uniform float iTime;
uniform float iTimeDelta;
uniform float iFrameRate;
uniform int iFrame;
uniform vec4 iDate;

out vec4 glazeFragColor;

${source}

void main() {
    vec4 fragColor = vec4(0.0);
    mainImage(fragColor, gl_FragCoord.xy);
    glazeFragColor = vec4(fragColor.rgb, 1.0);
}
`;
}

function computeDateVector(now: Date): readonly [number, number, number, number] {
    const secondsOfDay =
        now.getHours() * 3600 +
        now.getMinutes() * 60 +
        now.getSeconds() +
        now.getMilliseconds() / 1000;

    return [now.getFullYear(), now.getMonth(), now.getDate(), secondsOfDay];
}

/**
 * Adapte un shader Shadertoy minimal (mainImage + uniforms temporels et résolution) vers une
 * PipelineDescription glaze (D-04, D-34).
 */
export function createShadertoyAdapter(options: ShadertoyAdapterOptions): ShadertoyAdapter {
    const uniforms = options.uniforms ?? new Uniforms();
    const passId = options.passId ?? 'shadertoy-main';

    let accumulatedWindowSeconds = 0;
    let framesInWindow = 0;
    let currentFrameRate = INITIAL_FRAME_RATE;

    const description: PipelineDescription = {
        passes: [
            {
                id: passId,
                cadence: 'frame',
                fragmentShader: wrapShadertoyFragment(options.fragmentShader),
                target: 'screen',
            },
        ],
    };

    function updateFrameRate(deltaSeconds: number): number {
        if (deltaSeconds <= 0) {
            return currentFrameRate;
        }
        accumulatedWindowSeconds += deltaSeconds;
        framesInWindow += 1;

        if (accumulatedWindowSeconds >= FRAME_RATE_WINDOW_SECONDS) {
            currentFrameRate = framesInWindow / accumulatedWindowSeconds;
            accumulatedWindowSeconds = 0;
            framesInWindow = 0;
        }

        return currentFrameRate;
    }

    function updateFrame(input: ShadertoyFrameInput): void {
        const frameRate = updateFrameRate(input.deltaSeconds);

        uniforms.setMany(
            {
                iResolution: [input.width, input.height, 1],
                iTime: input.elapsedSeconds,
                iTimeDelta: input.deltaSeconds,
                iFrameRate: frameRate,
                iFrame: input.frameIndex,
                iDate: computeDateVector(input.now ?? new Date()),
            },
            { notify: false },
        );
    }

    function reset(): void {
        accumulatedWindowSeconds = 0;
        framesInWindow = 0;
        currentFrameRate = INITIAL_FRAME_RATE;
    }

    return {
        description,
        uniforms,
        updateFrame,
        reset,
    };
}
