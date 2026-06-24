import type { LucideIcon } from "lucide-react"
import type { Metric } from "../types"

interface MetricCardProps {
  icon: LucideIcon
  label: string
  metric: Metric
  intent?: "risk" | "good" | "cost" | "neutral"
}

function formatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}

function formatBaseline(value: number, unit: string): string {
  if (unit === "$M") {
    return `$${formatValue(value)}M`
  }
  if (unit.startsWith("/")) {
    return `${formatValue(value)}${unit}`
  }
  if (unit === "%") {
    return `${formatValue(value)}%`
  }
  return `${formatValue(value)} ${unit}`
}

export function MetricCard({ icon: Icon, label, metric, intent = "neutral" }: MetricCardProps) {
  const baseline =
    metric.baseline === null
      ? "No baseline"
      : formatBaseline(metric.baseline, metric.unit)

  return (
    <article className={`metric-card metric-card--${intent}`}>
      <div className="metric-card__icon">
        <Icon size={18} strokeWidth={2.2} />
      </div>
      <div>
        <p className="metric-card__label">{label}</p>
        <div className="metric-card__value">
          <span>{formatValue(metric.value)}</span>
          <small>{metric.unit}</small>
        </div>
        <p className="metric-card__baseline">Baseline {baseline}</p>
      </div>
    </article>
  )
}
