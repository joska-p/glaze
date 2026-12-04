import type { UniformValue } from '../pipeline/types.ts';
import type { FrameContext } from './types.ts';

/**
 * Builds the standard environment for one rendered frame. `uResolution` is the drawing-buffer size.
 * Values that depend on a controller are only present when that controller is active.
 */
export function createFrameEnvironment(context: FrameContext): Record<string, UniformValue> {
    const environment: Record<string, UniformValue> = {
        uResolution: [context.width, context.height],
        uTime: context.elapsedSeconds,
        uFrameDelta: context.deltaSeconds,
        uFrame: context.frameIndex,
    };

    if (context.view) {
        environment.uViewCenter = [context.view.center.x, context.view.center.y];
        environment.uViewZoom = context.view.zoom;
    }

    if (context.pointer) {
        environment.uPointerPosition = [context.pointer.position.x, context.pointer.position.y];
        environment.uPointerPreviousPosition = [
            context.pointer.previousPosition.x,
            context.pointer.previousPosition.y,
        ];
        environment.uPointerPressed = context.pointer.pressed ? 1 : 0;
    }

    return environment;
}
