import { useContext, useSyncExternalStore } from 'react';

import type { Uniforms } from '../core/pipeline/Uniforms.ts';
import type { Pointer } from '../core/pointer/Pointer.ts';
import type { GlazeSurface, SurfaceRegistry } from '../core/surface/SurfaceRegistry.ts';
import type { Clock } from '../core/time/Clock.ts';
import type { View } from '../core/view/View.ts';
import { GlazeContext } from './GlazeContext.ts';
import type { GlazeContextValue, GlazeControllers } from './types.ts';

function useGlazeContext(): GlazeContextValue {
    const context = useContext(GlazeContext);
    if (context === null) {
        throw new Error('Les hooks glaze doivent être appelés à l’intérieur d’un <GlazeProvider>.');
    }
    return context;
}

/** Contrôleurs partagés du provider le plus proche : l'UI et le canvas parlent aux mêmes objets. */
export function useGlaze(): GlazeControllers {
    return useGlazeContext().controllers;
}

/** Un contrôleur désactivé (`null`) est une erreur d'usage : on le signale plutôt que de mentir. */
function requireController<T>(value: T | null, hookName: string): T {
    if (value === null) {
        throw new Error(
            `${hookName} : le contrôleur est désactivé dans ce <GlazeProvider> (prop à null).`,
        );
    }
    return value;
}

export function useView(): View {
    return requireController(useGlaze().view, 'useView');
}

/** @public */
export function usePointer(): Pointer {
    return requireController(useGlaze().pointer, 'usePointer');
}

export function useClock(): Clock {
    return requireController(useGlaze().clock, 'useClock');
}

/** @public */
export function useUniforms(): Uniforms {
    return useGlaze().uniforms;
}

/**
 * Registre de la surface du canvas. Réservé à la façade : le consommateur passe par `useSurface`,
 * qui attend que la surface existe.
 */
export function useSurfaceRegistry(): SurfaceRegistry {
    return useGlazeContext().surfaceRegistry;
}

/**
 * Surface GPU du <GlazeCanvas> le plus proche, ou `null` avant son montage. Le composant est
 * re-rendu quand la surface apparaît ou disparaît, donc il n'a pas à deviner l'ordre de montage.
 */
export function useSurface(): GlazeSurface | null {
    const registry = useSurfaceRegistry();
    return useSyncExternalStore(registry.subscribe, registry.get, registry.get);
}
