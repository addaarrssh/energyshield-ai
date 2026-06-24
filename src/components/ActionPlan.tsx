import { ArrowRight, CheckCircle2, Clock3, Route } from "lucide-react"
import type { Action } from "../types"

interface ActionPlanProps {
  actions: Action[]
}

function actionLabel(action: Action): string {
  return action.action_type === "spr_release" ? "SPR bridge" : "Reroute cargo"
}

export function ActionPlan({ actions }: ActionPlanProps) {
  const topActions = actions.slice(0, 9)

  return (
    <section className="panel action-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Recommendations</p>
          <h2>Ranked response plan</h2>
        </div>
        <Route size={20} />
      </div>
      <div className="action-table">
        <div className="action-table__head">
          <span>Rank</span>
          <span>Action</span>
          <span>Allocation</span>
          <span>Decision</span>
          <span>ETA</span>
        </div>
        {topActions.map((action) => (
          <article className="action-row" key={`${action.rank}-${action.source}-${action.destination}`}>
            <span className="rank-cell">#{action.rank}</span>
            <div className="action-route">
              <strong>{actionLabel(action)}</strong>
              <p>
                {action.source} <ArrowRight size={13} /> {action.destination}
              </p>
              <small>{action.crude_grade}</small>
            </div>
            <span>{action.allocation_kbpd.toFixed(1)} kbpd</span>
            <span className="score-cell">
              <CheckCircle2 size={14} />
              {action.decision_score}
            </span>
            <span className="eta-cell">
              <Clock3 size={14} />
              {action.eta_days}d
            </span>
          </article>
        ))}
      </div>
    </section>
  )
}
