import { useEffect, useRef } from 'react';

import { PipelineRuntime } from '../core/pipeline/PipelineRuntime.ts';
import type { Pointer } from '../core/pointer/Pointer.ts';
import { FrameScheduler } from '../core/time/FrameScheduler.ts';
import { clientToCanvasPoint, screenToScene } from '../core/view/coordinates.ts';
import type { Point2D } from '../core/view/types.ts';
import type { GlazeCanvasProps } from './types.ts';

function toError(value: unknown): Error {
    return value instanceof Error ? value : new Error(String(value));
}

function readPointerPosition(canvas: HTMLCanvasElement, event: PointerEvent): Point2D {
    const rect = canvas.getBoundingClientRect();
    const point = clientToCanvasPoint(event.clientX, event.clientY, rect);
    return screenToScene(point, { width: rect.width, height: rect.height });
}

/** Branche les événements du pointeur sur le canvas (D-42) et renvoie la fonction de débranchement. */
function bindPointerEvents(canvas: HTMLCanvasElement, pointer: Pointer): () => void {
    const handlePointerDown = (event: PointerEvent) => {
        if (event.button !== 0) {
            return;
        }
        pointer.press(readPointerPosition(canvas, event));
    };
    const handlePointerMove = (event: PointerEvent) => {
        pointer.move(readPointerPosition(canvas, event));
    };
    const handlePointerUp = (event: PointerEvent) => {
        if (event.button !== 0) {
            return;
        }
        pointer.release();
    };
    const handlePointerRelease = () => {
        pointer.release();
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerRelease);
    canvas.addEventListener('pointerleave', handlePointerRelease);

    return () => {
        canvas.removeEventListener('pointerdown', handlePointerDown);
        canvas.removeEventListener('pointermove', handlePointerMove);
        canvas.removeEventListener('pointerup', handlePointerUp);
        canvas.removeEventListener('pointercancel', handlePointerRelease);
        canvas.removeEventListener('pointerleave', handlePointerRelease);
    };
}

function syncCanvasDrawingBuffer(canvas: HTMLCanvasElement): boolean {
    const rect = canvas.getBoundingClientRect();
    const devicePixelRatio = globalThis.devicePixelRatio || 1;
    const targetWidth = Math.max(1, Math.round(rect.width * devicePixelRatio));
    const targetHeight = Math.max(1, Math.round(rect.height * devicePixelRatio));

    if (canvas.width === targetWidth && canvas.height === targetHeight) {
        return false;
    }

    canvas.width = targetWidth;
    canvas.height = targetHeight;
    return true;
}

/**
 * Façade React fine au-dessus de PipelineRuntime et FrameScheduler (D-02, D-36). Toute valeur qui
 * change à chaque frame reste hors de l'état React.
 */
export function GlazeCanvas({
    pipeline,
    uniforms,
    clock,
    view,
    pointer,
    mode = 'continuous',
    onMount,
    onBeforeFrame,
    onError,
    className,
    style,
}: GlazeCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const schedulerRef = useRef<FrameScheduler | null>(null);
    const modeRef = useRef(mode);
    const onMountRef = useRef(onMount);
    const onBeforeFrameRef = useRef(onBeforeFrame);
    const onErrorRef = useRef(onError);

    modeRef.current = mode;
    onMountRef.current = onMount;
    onBeforeFrameRef.current = onBeforeFrame;
    onErrorRef.current = onError;

    useEffect(() => {
        schedulerRef.current?.setMode(mode);
    }, [mode]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }

        syncCanvasDrawingBuffer(canvas);

        const gl = canvas.getContext('webgl2');
        if (!gl) {
            const error = new Error('Impossible d’initialiser un contexte WebGL2.');
            onErrorRef.current?.(error);
            return;
        }

        let runtime: PipelineRuntime | null = null;
        let scheduler: FrameScheduler | null = null;

        try {
            runtime = new PipelineRuntime({
                gl,
                description: pipeline,
                uniforms,
                onInvalidate: () => scheduler?.invalidate(),
            });

            scheduler = new FrameScheduler({
                mode: modeRef.current,
                clock,
                onFrame: (frame) => {
                    if (!runtime) {
                        return;
                    }
                    if (view) {
                        runtime.uniforms.setMany(
                            {
                                uViewCenter: [view.center.x, view.center.y],
                                uViewZoom: view.zoom,
                                uResolution: [canvas.width, canvas.height],
                            },
                            { notify: false },
                        );
                    }
                    if (pointer) {
                        runtime.uniforms.setMany(
                            {
                                uPointerPosition: [pointer.position.x, pointer.position.y],
                                uPointerPreviousPosition: [
                                    pointer.previousPosition.x,
                                    pointer.previousPosition.y,
                                ],
                                uPointerPressed: pointer.pressed ? 1 : 0,
                            },
                            { notify: false },
                        );
                    }
                    onBeforeFrameRef.current?.({
                        frame,
                        width: canvas.width,
                        height: canvas.height,
                        uniforms: runtime.uniforms,
                    });
                    runtime.render(frame.ticksDue);
                    pointer?.endFrame();
                },
            });
        } catch (error) {
            runtime?.dispose();
            const normalized = toError(error);
            if (onErrorRef.current) {
                onErrorRef.current(normalized);
            } else {
                console.error(normalized);
            }
            return;
        }

        schedulerRef.current = scheduler;

        const unsubscribeView = view?.subscribe(() => {
            scheduler?.invalidate();
        });

        const unsubscribePointer = pointer?.subscribe(() => {
            scheduler?.invalidate();
        });
        const unbindPointer = pointer ? bindPointerEvents(canvas, pointer) : null;

        const resizeObserver = new ResizeObserver(() => {
            if (syncCanvasDrawingBuffer(canvas)) {
                scheduler.invalidate();
            }
        });
        resizeObserver.observe(canvas);

        scheduler.start();
        const cleanupMount = onMountRef.current?.(canvas);

        return () => {
            if (typeof cleanupMount === 'function') {
                cleanupMount();
            }
            unsubscribeView?.();
            unsubscribePointer?.();
            unbindPointer?.();
            resizeObserver.disconnect();
            scheduler.dispose();
            runtime.dispose();
            schedulerRef.current = null;
        };
    }, [pipeline, uniforms, clock, view, pointer]);

    return <canvas ref={canvasRef} className={className} style={style} />;
}
