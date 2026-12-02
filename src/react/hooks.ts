import { useContext } from 'react';

import type { Uniforms } from '../core/pipeline/Uniforms.ts';
import type { Pointer } from '../core/pointer/Pointer.ts';
import type { Clock } from '../core/time/Clock.ts';
import type { View } from '../core/view/View.ts';
import { GlazeContext } from './GlazeContext.ts';
import type { GlazeControllers } from './types.ts';

/** Contrôleurs partagés du provider le plus proche : l'UI et le canvas parlent aux mêmes objets. */
export function useGlaze(): GlazeControllers {
    const context = useContext(GlazeContext);
    if (context === null) {
        throw new Error('useGlaze doit être appelé à l’intérieur d’un <GlazeProvider>.');
    }
    return context;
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

export function usePointer(): Pointer {
    return requireController(useGlaze().pointer, 'usePointer');
}

export function useClock(): Clock {
    return requireController(useGlaze().clock, 'useClock');
}

export function useUniforms(): Uniforms {
    return useGlaze().uniforms;
}
