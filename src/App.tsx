import { useState } from 'react';

import {
    DEFAULT_SCENARIO_ENTRY,
    getScenarioEntry,
    isScenarioEntryId,
    scenarioOptions,
} from './scenarios/registry';
import type { ScenarioEntryId } from './scenarios/registry';

export function App() {
    const [id, setId] = useState<ScenarioEntryId>(DEFAULT_SCENARIO_ENTRY.id);
    const { Scenario } = getScenarioEntry(id);

    function handleSelect(e: React.ChangeEvent<HTMLSelectElement, HTMLSelectElement>) {
        const value = e.currentTarget.value;
        const id = isScenarioEntryId(value) ? value : DEFAULT_SCENARIO_ENTRY.id;
        setId(id);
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
                        return (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        );
                    })}
                </select>
            </div>
            <Scenario />
        </div>
    );
}
