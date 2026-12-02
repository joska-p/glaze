import { useContext, useRef } from 'react';

import { Uniforms } from '../core/pipeline/Uniforms.ts';
import { Pointer } from '../core/pointer/Pointer.ts';
import { Clock } from '../core/time/Clock.ts';
import { View } from '../core/view/View.ts';
import { GlazeContext } from './GlazeContext.ts';
import type { GlazeControllers, GlazeDefaultControllers } from './types.ts';

/** Contrôleurs par défaut, créés une seule fois et stables pour toute la vie du composant. */
export function useDefaultControllers(): GlazeDefaultControllers {
    const ref = useRef<GlazeDefaultControllers | null>(null);
    if (ref.current === null) {
        ref.current = {
            view: new View(),
            pointer: new Pointer(),
            clock: new Clock(),
            uniforms: new Uniforms(),
        };
    }
    return ref.current;
}

/**
 * `undefined` retombe sur le fallback (défaut), sinon la prop s'impose — y compris `null`, qui
 * désactive. Le `??` ne conviendrait pas : il traiterait `null` comme une absence et empêcherait
 * toute désactivation.
 */
export function resolveController<T>(prop: T | null | undefined, fallback: T | null): T | null {
    return prop === undefined ? fallback : prop;
}

/** Contrôleurs du canvas : ceux du provider le plus proche, sinon des défauts locaux. */
export function useCanvasControllers(): GlazeControllers {
    const context = useContext(GlazeContext);
    const defaults = useDefaultControllers();
    return {
        clock: context ? context.clock : defaults.clock,
        uniforms: context ? context.uniforms : defaults.uniforms,
        view: context ? context.view : defaults.view,
        pointer: context ? context.pointer : defaults.pointer,
    };
}
