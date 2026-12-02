import { createContext } from 'react';

import type { GlazeControllers } from './types.ts';

/**
 * Contexte des contrôleurs partagés entre la façade et l'interface du consumer. `null` signifie
 * qu'aucun <GlazeProvider> n'est présent ; les hooks refusent alors de s'exécuter.
 */
export const GlazeContext = createContext<GlazeControllers | null>(null);
