import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import type { TimelinePoint } from "../types"

interface ImpactTimelineProps {
  points: TimelinePoint[]
}

export function ImpactTimeline({ points }: ImpactTimelineProps) {
  return (
    <section className="panel chart-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Impact curve</p>
          <h2>No-action vs optimized utilization</h2>
        </div>
      </div>
      <div className="chart-wrap" role="img" aria-label="Line chart comparing refinery utilization over days">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
            <CartesianGrid stroke="#e7eaee" strokeDasharray="4 6" vertical={false} />
            <XAxis dataKey="day" tick={{ fill: "#637083", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis
              domain={[60, 102]}
              tick={{ fill: "#637083", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => `${value}%`}
            />
            <Tooltip
              contentStyle={{
                border: "1px solid #d9dee6",
                borderRadius: 8,
                boxShadow: "0 16px 42px rgba(35, 45, 63, 0.14)",
              }}
              labelFormatter={(label) => `Day ${label}`}
              formatter={(value, name) => [`${Number(value).toFixed(1)}%`, String(name)]}
            />
            <Line
              type="monotone"
              dataKey="no_action_utilization"
              name="No-action"
              stroke="#c44738"
              strokeWidth={2.4}
              dot={false}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="optimized_utilization"
              name="Optimized"
              stroke="#0f8a72"
              strokeWidth={2.8}
              dot={false}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="chart-legend">
        <span className="legend-item legend-item--danger">No-action</span>
        <span className="legend-item legend-item--safe">Optimized</span>
      </div>
    </section>
  )
}
