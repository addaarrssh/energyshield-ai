import { Shield } from "lucide-react"

interface ModelAssumptionsProps {
  assumptions: string[]
  confidence: number
  mode: "live" | "demo"
}

export function ModelAssumptions({ assumptions, confidence, mode }: ModelAssumptionsProps) {
  return (
    <section className="panel assumptions-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Model card</p>
          <h2>Confidence and caveats</h2>
        </div>
        <Shield size={20} />
      </div>
      <div className="confidence-gauge">
        <span>{confidence}%</span>
        <i style={{ width: `${confidence}%` }} />
      </div>
      <div className={`mode-banner mode-banner--${mode}`}>
        {mode === "live" ? "Live optimizer connected" : "Demo fallback active"}
      </div>
      <ul className="assumption-list">
        {assumptions.map((assumption) => (
          <li key={assumption}>{assumption}</li>
        ))}
      </ul>
    </section>
  )
}
