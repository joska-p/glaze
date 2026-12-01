import { clientToCanvasPoint, screenToScene } from './coordinates.ts';
import type { PanOptions, ZoomOptions } from './types.ts';
import type { View } from './View.ts';

const DEFAULT_PAN_BUTTON = 1;
const DEFAULT_ZOOM_FACTOR = 1.1;

/**
 * Branche le pan sur un canvas via un glisser-déposer (bouton du milieu par défaut, D-24, D-25).
 * Retourne une fonction de nettoyage à appeler au démontage.
 */
export function pan(canvas: HTMLCanvasElement, view: View, options: PanOptions = {}): () => void {
    const targetButton = options.button ?? DEFAULT_PAN_BUTTON;
    let activePointerId: number | null = null;
    let lastClientX = 0;
    let lastClientY = 0;

    function handlePointerDown(event: PointerEvent): void {
        if (event.button !== targetButton) {
            return;
        }
        event.preventDefault();
        activePointerId = event.pointerId;
        lastClientX = event.clientX;
        lastClientY = event.clientY;
        canvas.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: PointerEvent): void {
        if (event.pointerId !== activePointerId) {
            return;
        }
        const rect = canvas.getBoundingClientRect();
        const smallestSide = Math.min(rect.width, rect.height);
        if (smallestSide <= 0) {
            return;
        }

        const deltaX = event.clientX - lastClientX;
        const deltaY = event.clientY - lastClientY;
        lastClientX = event.clientX;
        lastClientY = event.clientY;

        const halfScale = smallestSide / 2;
        view.panBy(-deltaX / halfScale, deltaY / halfScale);
    }

    function stopDragging(event: PointerEvent): void {
        if (event.pointerId !== activePointerId) {
            return;
        }
        activePointerId = null;
        if (canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }
    }

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', stopDragging);
    canvas.addEventListener('pointercancel', stopDragging);

    return () => {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', stopDragging);
        canvas.removeEventListener('pointercancel', stopDragging);
    };
}

/**
 * Branche le zoom à la molette sur un canvas, centré sur le curseur (D-24, D-25, D-26). Retourne
 * une fonction de nettoyage à appeler au démontage.
 */
export function zoom(canvas: HTMLCanvasElement, view: View, options: ZoomOptions = {}): () => void {
    const zoomFactor = options.zoomFactor ?? DEFAULT_ZOOM_FACTOR;

    function handleWheel(event: WheelEvent): void {
        if (event.deltaY === 0) {
            return;
        }
        event.preventDefault();

        const rect = canvas.getBoundingClientRect();
        const canvasPoint = clientToCanvasPoint(event.clientX, event.clientY, rect);
        const scenePoint = screenToScene(canvasPoint, {
            width: rect.width,
            height: rect.height,
        });
        const factor = event.deltaY < 0 ? zoomFactor : 1 / zoomFactor;
        view.zoomAt(factor, scenePoint);
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
        canvas.removeEventListener('wheel', handleWheel);
    };
}
