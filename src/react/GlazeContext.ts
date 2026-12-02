import { createContext } from 'react';

import type { GlazeControllers } from './types.ts';

/**
 * Contexte des contrôleurs partagés entre la façade et l'interface du consumer (D-08). `null`
 * signifie qu'aucun <GlazeProvider> n'est présent : le canvas retombe alors sur ses propres
 * contrôleurs par défaut.
 */
export const GlazeContext = createContext<GlazeControllers | null>(null);
