import { lazy } from 'react';
import type { ComponentType } from 'react';

interface ScenarioEntryDefinition<TId extends string = string> {
    readonly id: TId;
    readonly label: string;
    readonly Scenario: ComponentType;
}

export const DEFAULT_SCENARIO_ENTRY = {
    id: 'conway',
    label: 'conway',
    Scenario: lazy(() =>
        import('./conway/Scenario').then((m) => ({
            default: m.Scenario,
        })),
    ),
} as const satisfies ScenarioEntryDefinition;

const SCENARIO_ENTRIES = [
    DEFAULT_SCENARIO_ENTRY,
    {
        id: 'fractal',
        label: 'fractal',
        Scenario: lazy(() =>
            import('./fractal/Scenario').then((m) => ({
                default: m.Scenario,
            })),
        ),
    },
    {
        id: 'shadertoy',
        label: 'shadertoy',
        Scenario: lazy(() =>
            import('./shadertoy/Scenario').then((m) => ({
                default: m.Scenario,
            })),
        ),
    },
    {
        id: 'speedlab',
        label: 'speed lab',
        Scenario: lazy(() =>
            import('./speedlab/Scenario').then((m) => ({
                default: m.Scenario,
            })),
        ),
    },
] as const satisfies readonly ScenarioEntryDefinition[];

export type ScenarioEntry = (typeof SCENARIO_ENTRIES)[number];

const scenarioEntryById = new Map<string, ScenarioEntry>(
    SCENARIO_ENTRIES.map((entry) => [entry.id, entry]),
);

export function getScenarioEntry(id: string | undefined): ScenarioEntry | undefined {
    return scenarioEntryById.get(id ?? '');
}

export const scenarioOptions = SCENARIO_ENTRIES.map(({ id, label }) => ({
    value: id,
    label,
}));
