import type { CSSProperties } from 'react';

import { useFps } from './useFps.ts';
import type { UseFpsOptions } from './useFps.ts';

export interface FpsProps extends UseFpsOptions {
    readonly className?: string;
    readonly style?: CSSProperties;
}

/**
 * Petit affichage FPS destiné au debug. Rend `null` tant que le moteur n'a pas produit de frame,
 * pour ne pas afficher de valeur trompeuse.
 */
export function Fps({ className, style, updateIntervalMs, smoothing }: FpsProps) {
    const fps = useFps({ updateIntervalMs, smoothing });

    if (fps === null) {
        return null;
    }

    return (
        <span className={className} style={style}>
            {fps} fps
        </span>
    );
}
