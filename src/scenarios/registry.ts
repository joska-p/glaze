import { lazy } from 'react';
import type { ComponentType } from 'react';

interface ScenarioEntryDefinition<TId extends string = string> {
    readonly id: TId;
    readonly label: string;
    readonly Scenario: ComponentType;
}

export const DEFAULT_SCENARIO_ENTRY = {
    id: 'conway',
    label: 'Conway',
    Scenario: lazy(() =>
        import('./conway/Scenario').then((m) => ({
            default: m.Scenario,
        })),
    ),
};

const SCENARIO_ENTRIES = [
    DEFAULT_SCENARIO_ENTRY,
] as const satisfies readonly ScenarioEntryDefinition[];

export type ScenarioEntry = (typeof SCENARIO_ENTRIES)[number];
export type ScenarioEntryId = ScenarioEntry['id'];

export const scenarioEntryById = new Map<string, ScenarioEntry>(
    SCENARIO_ENTRIES.map((entry) => [entry.id, entry]),
);

export function getScenarioEntry(id: string | undefined): ScenarioEntry | undefined {
    return scenarioEntryById.get(id ?? '');
}

export const scenarioOptions = SCENARIO_ENTRIES.map(({ id, label }) => ({
    value: id,
    label,
}));
