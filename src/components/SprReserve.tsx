import { Database } from "lucide-react"
import type { SprSchedule } from "../types"

export function SprReserve({ schedule }: { schedule: SprSchedule[] }) {
  return (
    <section className="panel spr-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">SPR</p>
          <h2>Bridge release schedule</h2>
        </div>
        <Database size={20} />
      </div>
      <div className="spr-list">
        {schedule.map((site) => (
          <article className="spr-row" key={`${site.site_id}-${site.destination}`}>
            <div>
              <strong>{site.site}</strong>
              <small>{site.destination}</small>
            </div>
            <span>{site.release_kbpd.toFixed(1)} kbpd</span>
            <div className="spr-usage">
              <i style={{ width: `${Math.min(100, site.capacity_used_percent)}%` }} />
            </div>
            <small>{site.capacity_used_percent.toFixed(1)}% capacity</small>
          </article>
        ))}
      </div>
    </section>
  )
}
