import type { CSSProperties, ReactNode } from 'react';

import type { PipelineDescription } from '../core/pipeline/types.ts';
import type { Uniforms } from '../core/pipeline/Uniforms.ts';
import type { Pointer } from '../core/pointer/Pointer.ts';
import type { SurfaceRegistry } from '../core/surface/SurfaceRegistry.ts';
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
 * Contrôleurs partagés entre l'interface du consumer et le canvas. `null` signifie que le
 * contrôleur est désactivé : la view n'alimente plus les uniforms `uView*`, le pointeur ne branche
 * plus d'événements, la clock fige le temps. Les uniforms ont toujours un objet.
 */
export interface GlazeControllers {
    readonly view: View | null;
    readonly pointer: Pointer | null;
    readonly clock: Clock | null;
    readonly uniforms: Uniforms;
}

/**
 * Valeur unique du contexte : les contrôleurs partagés et le registre où le canvas publie sa
 * surface. Les deux champs restent distincts même s'ils transitent ensemble.
 */
export interface GlazeContextValue {
    readonly controllers: GlazeControllers;
    readonly surfaceRegistry: SurfaceRegistry;
}

/**
 * Seul point de configuration des contrôleurs : `undefined` retombe sur le défaut, une instance
 * s'impose, `null` désactive — pour le canvas comme pour les hooks. La désactivation du pointeur
 * évite d'invalider le rendu quand l'expérience ne l'utilise pas ; celle de la clock fige le
 * temps.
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
