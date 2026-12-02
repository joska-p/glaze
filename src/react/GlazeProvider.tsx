import { useMemo } from 'react';

import { GlazeContext } from './GlazeContext.ts';
import type { GlazeControllers, GlazeProviderProps } from './types.ts';
import { resolveController, useDefaultControllers } from './useControllers.ts';

/**
 * Crée les contrôleurs partagés, retient ceux fournis en surcharge et respecte ceux désactivés
 * (`null`), puis les expose à l'interface du consumer comme au canvas (D-08). Seuls des objets
 * stables transitent par le contexte : aucune valeur qui change à chaque frame ne passe par l'état
 * React.
 */
export function GlazeProvider({ children, ...overrides }: GlazeProviderProps) {
    const defaults = useDefaultControllers();
    const value = useMemo<GlazeControllers>(
        () => ({
            view: resolveController(overrides.view, defaults.view),
            pointer: resolveController(overrides.pointer, defaults.pointer),
            clock: resolveController(overrides.clock, defaults.clock),
            uniforms: overrides.uniforms ?? defaults.uniforms,
        }),
        [overrides.view, overrides.pointer, overrides.clock, overrides.uniforms, defaults],
    );

    return <GlazeContext.Provider value={value}>{children}</GlazeContext.Provider>;
}
