import type { CSSProperties, ReactNode } from 'react';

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

/** Contrôleurs par défaut, toujours présents (jamais désactivés). */
export interface GlazeDefaultControllers {
    readonly view: View;
    readonly pointer: Pointer;
    readonly clock: Clock;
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
    readonly className?: string;
    readonly style?: CSSProperties;
}
