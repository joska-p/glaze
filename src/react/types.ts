import type { CSSProperties } from 'react';

import type { PipelineDescription } from '../core/pipeline/types.ts';
import type { Uniforms } from '../core/pipeline/Uniforms.ts';
import type { Clock } from '../core/time/Clock.ts';
import type { FrameInfo, FrameMode } from '../core/time/types.ts';

export interface GlazeFrameContext {
    readonly frame: FrameInfo;
    readonly width: number;
    readonly height: number;
    readonly uniforms: Uniforms;
}

export interface GlazeCanvasProps {
    readonly pipeline: PipelineDescription;
    readonly uniforms?: Uniforms;
    readonly clock?: Clock;
    readonly mode?: FrameMode;
    readonly onBeforeFrame?: (context: GlazeFrameContext) => void;
    readonly onError?: (error: Error) => void;
    readonly className?: string;
    readonly style?: CSSProperties;
}
