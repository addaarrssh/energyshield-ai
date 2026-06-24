import { Activity, AlertTriangle, Radar } from "lucide-react"
import type { SignalItem, SignalsData } from "../types"

function signalIcon(signal: SignalItem) {
  if (signal.severity === "high") {
    return <AlertTriangle size={16} />
  }
  if (signal.type === "AIS") {
    return <Radar size={16} />
  }
  return <Activity size={16} />
}

export function SignalStack({ data }: { data: SignalsData }) {
  return (
    <section className="panel signals-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Signals</p>
          <h2>Disruption indicators</h2>
        </div>
        <span className="timestamp">{new Date(data.as_of).toLocaleString()}</span>
      </div>
      <div className="signal-list">
        {data.signals.map((signal) => (
          <article className={`signal-row signal-row--${signal.severity}`} key={signal.id}>
            <div className="signal-row__icon">{signalIcon(signal)}</div>
            <div className="signal-row__body">
              <div className="signal-row__topline">
                <strong>{signal.title}</strong>
                <span>{signal.confidence}%</span>
              </div>
              <p>{signal.change}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
