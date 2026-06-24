import { RefreshCw, SlidersHorizontal } from "lucide-react"
import type { ScenarioRequest } from "../types"

interface ScenarioControllerProps {
  scenario: ScenarioRequest
  running: boolean
  onChange: (scenario: ScenarioRequest) => void
  onRun: () => void
}

const presets: Array<{ label: string; scenario: ScenarioRequest }> = [
  { label: "Base", scenario: { disruption_severity: 50, duration_days: 30, demand_stress: 0 } },
  { label: "Severe", scenario: { disruption_severity: 72, duration_days: 45, demand_stress: 8 } },
  { label: "Short Shock", scenario: { disruption_severity: 38, duration_days: 14, demand_stress: -2 } },
]

function updateNumber(
  scenario: ScenarioRequest,
  key: keyof ScenarioRequest,
  value: string,
): ScenarioRequest {
  return { ...scenario, [key]: Number(value) }
}

export function ScenarioController({ scenario, running, onChange, onRun }: ScenarioControllerProps) {
  return (
    <section className="panel scenario-panel" aria-label="Scenario controls">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Scenario Lab</p>
          <h2>Hormuz disruption stress test</h2>
        </div>
        <SlidersHorizontal size={20} />
      </div>

      <div className="preset-row" role="group" aria-label="Scenario presets">
        {presets.map((preset) => (
          <button
            className="segmented-button"
            type="button"
            key={preset.label}
            onClick={() => onChange(preset.scenario)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <label className="range-field">
        <span>
          Disruption severity <strong>{scenario.disruption_severity}%</strong>
        </span>
        <input
          min="0"
          max="100"
          step="1"
          type="range"
          value={scenario.disruption_severity}
          onChange={(event) => onChange(updateNumber(scenario, "disruption_severity", event.target.value))}
        />
      </label>

      <label className="range-field">
        <span>
          Duration <strong>{scenario.duration_days} days</strong>
        </span>
        <input
          min="7"
          max="60"
          step="1"
          type="range"
          value={scenario.duration_days}
          onChange={(event) => onChange(updateNumber(scenario, "duration_days", event.target.value))}
        />
      </label>

      <label className="range-field">
        <span>
          Demand stress <strong>{scenario.demand_stress > 0 ? "+" : ""}{scenario.demand_stress}%</strong>
        </span>
        <input
          min="-10"
          max="20"
          step="1"
          type="range"
          value={scenario.demand_stress}
          onChange={(event) => onChange(updateNumber(scenario, "demand_stress", event.target.value))}
        />
      </label>

      <button className="primary-action" type="button" onClick={onRun} disabled={running}>
        <RefreshCw className={running ? "spin" : ""} size={18} />
        {running ? "Optimizing" : "Run optimizer"}
      </button>
    </section>
  )
}
