import { useEffect, useRef } from 'react';

import { InputManager } from '../core/input/InputManager.ts';
import { PipelineRuntime } from '../core/pipeline/PipelineRuntime.ts';
import { FrameScheduler } from '../core/time/FrameScheduler.ts';
import { clientToCanvasPoint, screenToScene } from '../core/view/coordinates.ts';
import type { Point2D } from '../core/view/types.ts';
import { applyFrameUniforms } from './frameUniforms.ts';
import { useGlaze } from './hooks.ts';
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
 * Façade React fine au-dessus de PipelineRuntime et FrameScheduler (D-02, D-36). Les contrôleurs
 * viennent des props, du <GlazeProvider> ou de défauts locaux ; toute valeur qui change à chaque
 * frame reste hors de l'état React.
 */
export function GlazeCanvas(props: GlazeCanvasProps) {
    const {
        pipeline,
        mode = 'continuous',
        onMount,
        onBeforeFrame,
        onError,
        onRuntimeReady,
        className,
        style,
    } = props;
    const { clock, uniforms, view, pointer, canvasRef, inputManagerRef } = useGlaze();

    const schedulerRef = useRef<FrameScheduler | null>(null);
    const modeRef = useLatest(mode);
    const onMountRef = useLatest(onMount);
    const onBeforeFrameRef = useLatest(onBeforeFrame);
    const onErrorRef = useLatest(onError);
    const onRuntimeReadyRef = useLatest(onRuntimeReady);

    useEffect(() => {
        schedulerRef.current?.setMode(mode);
    }, [mode]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) {
            return;
        }

        syncCanvasDrawingBuffer(canvas);

        inputManagerRef.current = new InputManager(canvas);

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

        onRuntimeReadyRef.current?.(runtime);

        const unsubscribeView = view?.subscribe(() => {
            scheduler?.invalidate();
        });

        const unsubscribePointer = pointer?.subscribe(() => {
            scheduler?.invalidate();
        });

        const unsubscribes: (() => void)[] = [];
        if (pointer) {
            const manager = inputManagerRef.current;
            if (manager) {
                unsubscribes.push(
                    manager.subscribePointerDown((event) => {
                        if (event.button !== 0) {
                            return;
                        }
                        pointer.press(readPointerPosition(canvas, event));
                    }),
                );
                unsubscribes.push(
                    manager.subscribePointerMove((event) => {
                        pointer.move(readPointerPosition(canvas, event));
                    }),
                );
                unsubscribes.push(
                    manager.subscribePointerUp((event) => {
                        if (event.button !== 0) {
                            return;
                        }
                        pointer.release();
                    }),
                );
            }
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
            if (typeof cleanupMount === 'function') {
                cleanupMount();
            }
            unsubscribeView?.();
            unsubscribePointer?.();
            unsubscribes.forEach((unsubscribe) => unsubscribe());
            inputManagerRef.current?.dispose();
            inputManagerRef.current = null;
            resizeObserver.disconnect();
            scheduler.dispose();
            runtime.dispose();
            schedulerRef.current = null;
        };
    }, [pipeline, uniforms, clock, view, pointer]);

    return <canvas ref={canvasRef} className={className} style={style} />;
}
