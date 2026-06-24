import { Factory } from "lucide-react"
import type { RefineryImpact } from "../types"

interface RefineryMatrixProps {
  impacts: RefineryImpact[]
}

export function RefineryMatrix({ impacts }: RefineryMatrixProps) {
  return (
    <section className="panel refinery-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Network</p>
          <h2>Refinery impact matrix</h2>
        </div>
        <Factory size={20} />
      </div>
      <div className="refinery-table">
        <div className="refinery-table__head">
          <span>Refinery</span>
          <span>Shortfall</span>
          <span>Mitigated</span>
          <span>Optimized</span>
        </div>
        {impacts.map((impact) => (
          <article className="refinery-row" key={impact.refinery_id}>
            <div>
              <strong>{impact.name}</strong>
              <small>{impact.baseline_demand_kbpd.toFixed(0)} kbpd demand</small>
            </div>
            <span>{impact.disrupted_kbpd.toFixed(1)}</span>
            <span>{impact.mitigated_kbpd.toFixed(1)}</span>
            <span className="utilization-cell">
              <i style={{ width: `${Math.min(100, impact.utilization_optimized)}%` }} />
              {impact.utilization_optimized.toFixed(1)}%
            </span>
          </article>
        ))}
      </div>
    </section>
  )
}
