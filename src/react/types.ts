import type { CSSProperties, ReactNode } from 'react';

import type { InputManager } from '../core/input/InputManager.ts';
import type { PipelineRuntime } from '../core/pipeline/PipelineRuntime.ts';
import type { PipelineDescription } from '../core/pipeline/types.ts';
import type { Uniforms } from '../core/pipeline/Uniforms.ts';
import type { Pointer } from '../core/pointer/Pointer.ts';
import type { Clock } from '../core/time/Clock.ts';
import type { FrameInfo, FrameMode } from '../core/time/types.ts';
import type { View } from '../core/view/View.ts';

export interface GlazeFrameContext {
    readonly frame: FrameInfo;
    readonly width: number;
    readonly height: number;
    readonly uniforms: Uniforms;
}

/**
 * Contrôleurs partagés entre l'interface du consumer et le canvas (D-08). `null` signifie que le
 * contrôleur est désactivé : la view n'alimente plus les uniforms `uView*`, le pointeur ne branche
 * plus d'événements (D-28), la clock fige le temps (D-10). Les uniforms ont toujours un objet.
 */
export interface GlazeControllers {
    readonly view: View | null;
    readonly pointer: Pointer | null;
    readonly clock: Clock | null;
    readonly uniforms: Uniforms;
    /** Le canvas du <GlazeCanvas> le plus proche, renseigné après son premier rendu. */
    readonly canvasRef: { current: HTMLCanvasElement | null };
    /** Gestionnaire d'entrées unifié sur le canvas, créé par <GlazeCanvas>. */
    readonly inputManagerRef: { current: InputManager | null };
}

/**
 * Seul point de configuration des contrôleurs : `undefined` retombe sur le défaut, une instance
 * s'impose, `null` désactive — pour le canvas comme pour les hooks. La désactivation du pointeur
 * évite d'invalider le rendu quand l'expérience ne l'utilise pas (D-28) ; celle de la clock fige le
 * temps (D-10).
 */
export interface GlazeProviderProps {
    readonly view?: View | null;
    readonly pointer?: Pointer | null;
    readonly clock?: Clock | null;
    readonly uniforms?: Uniforms;
    readonly children?: ReactNode;
}

export interface GlazeCanvasProps {
    readonly pipeline: PipelineDescription;
    readonly mode?: FrameMode;
    readonly onMount?: (canvas: HTMLCanvasElement) => (() => void) | void;
    readonly onBeforeFrame?: (context: GlazeFrameContext) => void;
    readonly onError?: (error: Error) => void;
    /** Appelé après la création du PipelineRuntime (contexte WebGL disponible). */
    readonly onRuntimeReady?: (runtime: PipelineRuntime) => void;
    readonly className?: string;
    readonly style?: CSSProperties;
}
