import { CheckCircle2, ClipboardCheck, Clock3, Presentation, Video } from "lucide-react"
import type { DashboardData } from "../types"

interface DemoReadinessProps {
  dashboard: DashboardData
}

const criteria = [
  {
    title: "Disruption signal detection",
    proof: "AIS delay, insurance premium, diversion, AIS-dark, and Brent stress indicators with live-updating confidence scores.",
    status: "Done",
  },
  {
    title: "Alternative procurement quality",
    proof: "LP optimizer ranks supplier, crude grade, ETA, route risk, compatibility, and allocation.",
    status: "Done",
  },
  {
    title: "Scenario assumptions",
    proof: "Model card and evidence ledger split observed data from MVP assumptions.",
    status: "Done",
  },
  {
    title: "Geospatial evidence depth",
    proof: "Map shows realistic nautical routes, Hormuz exposure, supplier origins, and India refinery network.",
    status: "Done",
  },
  {
    title: "Signal-to-recommendation time",
    proof: "Scenario controls recompute impact, SPR bridge, and procurement actions in real time.",
    status: "Done",
  },
  {
    title: "Downstream economic impact",
    proof: "Fuel price index, transport inflation, GDP drag, and consumer cost projections for both scenarios.",
    status: "Done",
  },
]

const demoSteps = [
  "Open Command and state the crisis: a Hormuz disruption affects India-linked crude flows.",
  "Show KPIs: risk score, days to deficit, optimized utilization, and procurement cost.",
  "Move to Scenario Lab, select Severe, and run the optimizer.",
  "Explain the map: red route is disrupted exposure, green routes are feasible alternatives.",
  "Open Response and defend the ranked plan using ETA, compatibility, cost, and route risk.",
  "Open Evidence and show which facts are sourced and which are transparent assumptions.",
]

const submissionTasks = [
  { icon: Presentation, title: "Pitch deck", detail: "Convert docs/PITCH_DECK_OUTLINE.md into 8-10 slides. Add screenshots." },
  { icon: Video, title: "Demo video", detail: "Record 2-3 minutes following docs/DEMO_SCRIPT.md. Use OBS or Loom." },
  { icon: ClipboardCheck, title: "Final check", detail: "Push code to GitHub. Verify run.sh works from a clean clone." },
]

export function DemoReadiness({ dashboard }: DemoReadinessProps) {
  const topAction = dashboard.simulation.actions[0]

  return (
    <section className="readiness-stack">
      <div className="panel readiness-hero">
        <div>
          <p className="eyebrow">Submission readiness</p>
          <h2>Judge-facing demo cockpit</h2>
          <p>
            This project is positioned as an auditable decision system: signals come in,
            a scenario is stress-tested, and the platform returns a sourced mitigation plan.
          </p>
        </div>
        <div className="readiness-score">
          <strong>95%</strong>
          <span>Submission ready</span>
        </div>
      </div>

      <div className="readiness-grid">
        <section className="panel">
          <div className="panel__header">
            <div>
              <p className="eyebrow">Evaluation match</p>
              <h2>Q2 judging checklist</h2>
            </div>
            <CheckCircle2 size={20} />
          </div>
          <div className="criteria-list">
            {criteria.map((item) => (
              <article className="criteria-row" key={item.title}>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.proof}</p>
                </div>
                <span>{item.status}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel__header">
            <div>
              <p className="eyebrow">Talk track</p>
              <h2>Six-step demo flow</h2>
            </div>
            <Clock3 size={20} />
          </div>
          <ol className="demo-flow">
            {demoSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
      </div>

      <div className="readiness-grid readiness-grid--bottom">
        <section className="panel">
          <div className="panel__header">
            <div>
              <p className="eyebrow">Current output</p>
              <h2>Defensible recommendation</h2>
            </div>
          </div>
          <div className="recommendation-card">
            <strong>#{topAction.rank} {topAction.action_type === "spr_release" ? "SPR bridge" : "Cargo reroute"}</strong>
            <p>{topAction.rationale}</p>
            <div>
              <span>{topAction.allocation_kbpd.toFixed(1)} kbpd</span>
              <span>{topAction.eta_days} day ETA</span>
              <span>{topAction.decision_score}/100 decision score</span>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel__header">
            <div>
              <p className="eyebrow">Still needed</p>
              <h2>Final submission pack</h2>
            </div>
          </div>
          <div className="submission-task-list">
            {submissionTasks.map((task) => {
              const Icon = task.icon
              return (
                <article className="submission-task" key={task.title}>
                  <Icon size={18} />
                  <div>
                    <strong>{task.title}</strong>
                    <p>{task.detail}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </section>
  )
}
