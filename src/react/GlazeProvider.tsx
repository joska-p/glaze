import { useMemo } from 'react';

import { Uniforms } from '../core/pipeline/Uniforms.ts';
import { Pointer } from '../core/pointer/Pointer.ts';
import { SurfaceRegistry } from '../core/surface/SurfaceRegistry.ts';
import { Clock } from '../core/time/Clock.ts';
import { View } from '../core/view/View.ts';
import { GlazeContext } from './GlazeContext.ts';
import type { GlazeContextValue, GlazeControllers, GlazeProviderProps } from './types.ts';

/**
 * Crée les contrôleurs partagés, retient ceux fournis en surcharge et respecte ceux désactivés
 * (`null`), puis les expose à l'interface du consumer comme au canvas. Il crée aussi le registre
 * vide où le canvas publiera sa surface. Seuls des objets stables transitent par le contexte :
 * aucune valeur qui change à chaque frame ne passe par l'état React.
 */
export function GlazeProvider({ children, ...overrides }: GlazeProviderProps) {
    const controllers = useMemo<GlazeControllers>(
        () => ({
            view: overrides.view === undefined ? new View() : overrides.view,
            pointer: overrides.pointer === undefined ? new Pointer() : overrides.pointer,
            clock: overrides.clock === undefined ? new Clock() : overrides.clock,
            uniforms: overrides.uniforms ?? new Uniforms(),
        }),
        [overrides.view, overrides.pointer, overrides.clock, overrides.uniforms],
    );
    const surfaceRegistry = useMemo(() => new SurfaceRegistry(), []);
    const value = useMemo<GlazeContextValue>(
        () => ({ controllers, surfaceRegistry }),
        [controllers, surfaceRegistry],
    );

    return <GlazeContext.Provider value={value}>{children}</GlazeContext.Provider>;
}
