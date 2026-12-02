import type { UniformValue } from '../core/pipeline/types.ts';
import type { Uniforms } from '../core/pipeline/Uniforms.ts';
import type { Pointer } from '../core/pointer/Pointer.ts';
import type { View } from '../core/view/View.ts';

export interface FrameUniforms {
    readonly uniforms: Uniforms;
    readonly width: number;
    readonly height: number;
    readonly view: View | null;
    readonly pointer: Pointer | null;
}

/**
 * Injecte les uniforms de frame sans notifier : ces valeurs changent à chaque frame et ne doivent
 * pas redéclencher d'invalidation. `uResolution` suit le drawing buffer ; les uniforms de vue et de
 * pointeur ne sont injectés que si le contrôleur est actif sur le canvas (D-21, D-28, D-42).
 */
export function applyFrameUniforms({
    uniforms,
    width,
    height,
    view,
    pointer,
}: FrameUniforms): void {
    const entries: Record<string, UniformValue> = { uResolution: [width, height] };

    if (view) {
        entries.uViewCenter = [view.center.x, view.center.y];
        entries.uViewZoom = view.zoom;
    }

    if (pointer) {
        entries.uPointerPosition = [pointer.position.x, pointer.position.y];
        entries.uPointerPreviousPosition = [pointer.previousPosition.x, pointer.previousPosition.y];
        entries.uPointerPressed = pointer.pressed ? 1 : 0;
    }

    uniforms.setMany(entries, { notify: false });
}
