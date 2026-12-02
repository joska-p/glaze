import { useEffect } from 'react';

import { clientToCanvasPoint, screenToScene } from '../core/view/coordinates.ts';
import type { View } from '../core/view/View.ts';
import { useGlaze } from './hooks.ts';

const DEFAULT_PAN_BUTTON = 1;
const DEFAULT_ZOOM_FACTOR = 1.1;

/**
 * Contrôle de caméra déclaratif pour une `View` (pan + zoom).
 *
 * Se place dans l'arbre de `<GlazeProvider>` aux côtés de `<GlazeCanvas>` :
 *
 * ```tsx
 * <GlazeProvider view={view} ...>
 *   <GlazeCanvas pipeline={...} />
 *   <CameraControls view={view} enablePan={true} enableZoom={true} />
 * </GlazeProvider>
 * ```
 *
 * Il récupère le canvas depuis le registre du contexte (option B) et s'abonne à l' `InputManager`
 * unifié. Le pan utilise le bouton du milieu par défaut ; le zoom utilise la molette centrée sur le
 * curseur. Aucun conflit avec le clic gauche (pointeur) car ce sont des entrées distinctes (D-23,
 * D-25).
 *
 * @todo Geste tactile (pinch-to-zoom, drag multi-doigt) : pas encore implémenté. L'InputManager est
 *   déjà conçu pour accueillir des abonnés `touchstart`/`touchmove`/`touchend` sans ajouter
 *   d'écouteurs DOM supplémentaires.
 */
export interface CameraControlsProps {
    /** View à piloter. Si omis, utilise la `view` du <GlazeProvider> le plus proche. */
    readonly view?: View;
    /** Active le pan (bouton du milieu par défaut). */
    readonly enablePan?: boolean;
    /** Active le zoom à la molette. */
    readonly enableZoom?: boolean;
    /** Bouton souris utilisé pour le pan (1 = bouton du milieu par défaut, D-25). */
    readonly panButton?: number;
    /** Facteur multiplicatif appliqué à chaque cran de molette (> 1). */
    readonly zoomFactor?: number;
}

export function CameraControls({
    view: viewProp,
    enablePan = true,
    enableZoom = true,
    panButton = DEFAULT_PAN_BUTTON,
    zoomFactor = DEFAULT_ZOOM_FACTOR,
}: CameraControlsProps) {
    const { view: contextView, canvasRef, inputManagerRef } = useGlaze();
    const view = viewProp ?? contextView;

    useEffect(() => {
        if (!view || (!enablePan && !enableZoom)) {
            return undefined;
        }

        const canvas = canvasRef.current;
        const manager = inputManagerRef.current;
        if (!canvas || !manager) {
            return undefined;
        }

        const unsubscribes: (() => void)[] = [];

        if (enableZoom) {
            unsubscribes.push(
                manager.subscribeWheel((event) => {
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
                }),
            );
        }

        if (enablePan) {
            let activePointerId: number | null = null;
            let lastClientX = 0;
            let lastClientY = 0;

            unsubscribes.push(
                manager.subscribePointerDown((event) => {
                    if (event.button !== panButton) {
                        return;
                    }
                    event.preventDefault();
                    activePointerId = event.pointerId;
                    lastClientX = event.clientX;
                    lastClientY = event.clientY;
                    canvas.setPointerCapture(event.pointerId);
                }),
            );

            unsubscribes.push(
                manager.subscribePointerMove((event) => {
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
                }),
            );

            unsubscribes.push(
                manager.subscribePointerUp((event) => {
                    if (event.pointerId !== activePointerId) {
                        return;
                    }
                    activePointerId = null;
                    if (canvas.hasPointerCapture(event.pointerId)) {
                        canvas.releasePointerCapture(event.pointerId);
                    }
                }),
            );
        }

        return () => {
            unsubscribes.forEach((unsubscribe) => unsubscribe());
        };
    }, [view, enablePan, enableZoom, panButton, zoomFactor, canvasRef]);

    return null;
}
