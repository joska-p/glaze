import { useState } from 'react';

import { DEFAULT_SCENARIO_ENTRY, getScenarioEntry, scenarioOptions } from './registry';
import type { ScenarioEntryId } from './registry';

export function App() {
    const [id, setId] = useState<ScenarioEntryId>(DEFAULT_SCENARIO_ENTRY.id);
    const { Scenario } = getScenarioEntry(id) ?? DEFAULT_SCENARIO_ENTRY;

    function handleSelect(e: React.ChangeEvent<HTMLSelectElement, HTMLSelectElement>) {
        const id = e.currentTarget.value;
        const scenarioId = getScenarioEntry(id) ? id : DEFAULT_SCENARIO_ENTRY.id;
        setId(scenarioId);
    }

    return (
        <div style={{ position: 'relative' }}>
            <div
                style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 6,
                    background: 'rgba(16, 17, 22, 0.72)',
                    color: '#f3f4f6',
                    fontFamily: 'system-ui, sans-serif',
                    fontSize: 13,
                    zIndex: 10,
                }}
            >
                <label htmlFor="scenario-select">Choose a scenario:</label>
                <select name="scenarios" id="scenario-select" onChange={handleSelect} value={id}>
                    {scenarioOptions.map((option) => {
                        return <option value={option.value}>{option.label}</option>;
                    })}
                </select>
            </div>
            <Scenario />
        </div>
    );
}
