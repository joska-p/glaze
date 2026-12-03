import { useEffect, useRef } from 'react';

import { InputManager } from '../core/input/InputManager.ts';
import { PipelineRuntime } from '../core/pipeline/PipelineRuntime.ts';
import { FrameScheduler } from '../core/time/FrameScheduler.ts';
import type { FrameInfo } from '../core/time/types.ts';
import { clientToCanvasPoint, screenToScene } from '../core/view/coordinates.ts';
import type { Point2D } from '../core/view/types.ts';
import { applyFrameUniforms } from './frameUniforms.ts';
import { useEngineStore, useGlaze } from './hooks.ts';
import type { GlazeCanvasProps } from './types.ts';
import { useLatest } from './useLatest.ts';

function toError(value: unknown): Error {
    return value instanceof Error ? value : new Error(String(value));
}

function readPointerPosition(canvas: HTMLCanvasElement, event: PointerEvent): Point2D {
    const rect = canvas.getBoundingClientRect();
    const point = clientToCanvasPoint(event.clientX, event.clientY, rect);
    return screenToScene(point, { width: rect.width, height: rect.height });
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
 * Façade React fine au-dessus de PipelineRuntime et FrameScheduler. Les contrôleurs viennent du
 * <GlazeProvider> ; le canvas possède son moteur et le publie dans le store du provider, que les
 * contrôles lisent via `useEngine`. Toute valeur qui change à chaque frame reste hors de l'état
 * React.
 */
export function GlazeCanvas(props: GlazeCanvasProps) {
    const {
        pipeline,
        mode = 'continuous',
        onMount,
        onBeforeFrame,
        onError,
        className,
        style,
    } = props;
    const { clock, uniforms, view, pointer } = useGlaze();
    const engineStore = useEngineStore();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const schedulerRef = useRef<FrameScheduler | null>(null);
    const modeRef = useLatest(mode);
    const onMountRef = useLatest(onMount);
    const onBeforeFrameRef = useLatest(onBeforeFrame);
    const onErrorRef = useLatest(onError);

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

        const inputManager = new InputManager(canvas);
        let runtime: PipelineRuntime | null = null;
        let scheduler: FrameScheduler | null = null;

        const frameListeners = new Set<(frame: FrameInfo) => void>();
        const subscribeFrame = (listener: (frame: FrameInfo) => void) => {
            frameListeners.add(listener);
            return () => {
                frameListeners.delete(listener);
            };
        };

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
                    applyFrameUniforms({
                        uniforms,
                        width: canvas.width,
                        height: canvas.height,
                        view,
                        pointer,
                    });
                    onBeforeFrameRef.current?.({
                        frame,
                        width: canvas.width,
                        height: canvas.height,
                        uniforms,
                    });
                    runtime.render(frame.ticksDue);
                    pointer?.endFrame();
                    for (const listener of frameListeners) {
                        listener(frame);
                    }
                },
            });
        } catch (error) {
            runtime?.dispose();
            inputManager.dispose();
            const normalized = toError(error);
            if (onErrorRef.current) {
                onErrorRef.current(normalized);
            } else {
                console.error(normalized);
            }
            return;
        }

        schedulerRef.current = scheduler;

        engineStore.publish({ canvas, inputManager, runtime, scheduler, subscribeFrame });

        const unsubscribeView = view?.subscribe(() => {
            scheduler?.invalidate();
        });

        const unsubscribePointer = pointer?.subscribe(() => {
            scheduler?.invalidate();
        });

        const unsubscribes: (() => void)[] = [];
        if (pointer) {
            unsubscribes.push(
                inputManager.subscribePointerDown((event) => {
                    if (event.button !== 0) {
                        return;
                    }
                    pointer.press(readPointerPosition(canvas, event));
                }),
            );
            unsubscribes.push(
                inputManager.subscribePointerMove((event) => {
                    pointer.move(readPointerPosition(canvas, event));
                }),
            );
            unsubscribes.push(
                inputManager.subscribePointerUp((event) => {
                    if (event.button !== 0) {
                        return;
                    }
                    pointer.release();
                }),
            );
        }

        const resizeObserver = new ResizeObserver(() => {
            if (syncCanvasDrawingBuffer(canvas)) {
                scheduler.invalidate();
            }
        });
        resizeObserver.observe(canvas);

        scheduler.start();
        const cleanupMount = onMountRef.current?.(canvas);

        return () => {
            engineStore.clear();
            if (typeof cleanupMount === 'function') {
                cleanupMount();
            }
            unsubscribeView?.();
            unsubscribePointer?.();
            unsubscribes.forEach((unsubscribe) => unsubscribe());
            inputManager.dispose();
            resizeObserver.disconnect();
            scheduler.dispose();
            runtime.dispose();
            schedulerRef.current = null;
        };
    }, [pipeline, uniforms, clock, view, pointer, engineStore]);

    return <canvas ref={canvasRef} className={className} style={style} />;
}
