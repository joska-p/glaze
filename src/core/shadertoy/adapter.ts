import type { FrameContext } from '../engine/types.ts';
import type { PipelineDescription, UniformValue } from '../pipeline/types.ts';
import type { ShadertoyAdapter, ShadertoyAdapterOptions } from './types.ts';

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
 * description de pipeline glaze.
 */
export function createShadertoyAdapter(options: ShadertoyAdapterOptions): ShadertoyAdapter {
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

    function frameUniforms(context: FrameContext): Record<string, UniformValue> {
        const frameRate = updateFrameRate(context.deltaSeconds);

        return {
            iResolution: [context.width, context.height, 1],
            iTime: context.elapsedSeconds,
            iTimeDelta: context.deltaSeconds,
            iFrameRate: frameRate,
            iFrame: context.frameIndex,
            iDate: computeDateVector(new Date()),
        };
    }

    function reset(): void {
        accumulatedWindowSeconds = 0;
        framesInWindow = 0;
        currentFrameRate = INITIAL_FRAME_RATE;
    }

    return {
        description,
        frameUniforms,
        reset,
    };
}
