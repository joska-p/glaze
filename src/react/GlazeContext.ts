import { createContext } from 'react';

import type { GlazeContextValue } from './types.ts';

/**
 * Contexte unique du provider : contrôleurs partagés et registre de la surface du canvas. `null`
 * signifie qu'aucun <GlazeProvider> n'est présent ; les hooks refusent alors de s'exécuter.
 */
export const GlazeContext = createContext<GlazeContextValue | null>(null);
