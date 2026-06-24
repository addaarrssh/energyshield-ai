import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { TrendingUp, Fuel, Truck, IndianRupee } from "lucide-react"
import type { EconomicImpact, TimelinePoint } from "../types"

interface EconomicCascadeProps {
  points: TimelinePoint[]
  impact?: EconomicImpact
}

export function EconomicCascade({ points, impact }: EconomicCascadeProps) {
  const lastPoint = points[points.length - 1]
  const resolvedImpact =
    impact ??
    {
      no_action_fuel_hike_pct: Math.max(0, (lastPoint?.no_action_fuel_price_index ?? 100) - 100),
      optimized_fuel_hike_pct: Math.max(0, (lastPoint?.optimized_fuel_price_index ?? 100) - 100),
      no_action_transport_inflation_pct: lastPoint?.no_action_inflation_pct ?? 0,
      optimized_transport_inflation_pct: lastPoint?.optimized_inflation_pct ?? 0,
      estimated_gdp_drag_bps: 0,
      consumer_cost_increase_usd_m: 0,
    }

  return (
    <section className="panel economic-panel">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Downstream cascade</p>
          <h2>Economic impact projection</h2>
        </div>
        <TrendingUp size={20} />
      </div>

      <div className="economic-kpi-row">
        <article className="economic-kpi">
          <div className="economic-kpi__icon economic-kpi__icon--fuel">
            <Fuel size={16} />
          </div>
          <div>
            <span>Fuel price hike (no action)</span>
            <strong>+{resolvedImpact.no_action_fuel_hike_pct.toFixed(1)}%</strong>
          </div>
        </article>
        <article className="economic-kpi">
          <div className="economic-kpi__icon economic-kpi__icon--optimized">
            <Fuel size={16} />
          </div>
          <div>
            <span>Fuel price hike (optimized)</span>
            <strong>+{resolvedImpact.optimized_fuel_hike_pct.toFixed(1)}%</strong>
          </div>
        </article>
        <article className="economic-kpi">
          <div className="economic-kpi__icon economic-kpi__icon--transport">
            <Truck size={16} />
          </div>
          <div>
            <span>Transport inflation avoided</span>
            <strong>{(resolvedImpact.no_action_transport_inflation_pct - resolvedImpact.optimized_transport_inflation_pct).toFixed(1)} pp</strong>
          </div>
        </article>
        <article className="economic-kpi">
          <div className="economic-kpi__icon economic-kpi__icon--cost">
            <IndianRupee size={16} />
          </div>
          <div>
            <span>Consumer cost saved</span>
            <strong>${resolvedImpact.consumer_cost_increase_usd_m.toFixed(0)}M</strong>
          </div>
        </article>
      </div>

      <div className="economic-charts">
        <div className="economic-chart-col">
          <h3>Retail fuel price index</h3>
          <div className="chart-wrap chart-wrap--economic" role="img" aria-label="Fuel price index over time">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillDanger" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c44738" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#c44738" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillSafe" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f8a72" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#0f8a72" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e7eaee" strokeDasharray="4 6" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#637083", fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis
                  domain={[98, "auto"]}
                  tick={{ fill: "#637083", fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    border: "1px solid #d9dee6",
                    borderRadius: 8,
                    boxShadow: "0 16px 42px rgba(35, 45, 63, 0.14)",
                  }}
                  labelFormatter={(label) => `Day ${label}`}
                  formatter={(value, name) => [Number(value).toFixed(1), String(name)]}
                />
                <Area
                  type="monotone"
                  dataKey="no_action_fuel_price_index"
                  name="No-action"
                  stroke="#c44738"
                  strokeWidth={2.2}
                  fill="url(#fillDanger)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="optimized_fuel_price_index"
                  name="Optimized"
                  stroke="#0f8a72"
                  strokeWidth={2.6}
                  fill="url(#fillSafe)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="economic-chart-col">
          <h3>Transport inflation (%)</h3>
          <div className="chart-wrap chart-wrap--economic" role="img" aria-label="Transport inflation over time">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 6, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="fillInflationDanger" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c48b2b" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#c48b2b" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillInflationSafe" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#1c5f71" stopOpacity={0.18} />
                    <stop offset="100%" stopColor="#1c5f71" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e7eaee" strokeDasharray="4 6" vertical={false} />
                <XAxis dataKey="day" tick={{ fill: "#637083", fontSize: 12 }} tickLine={false} axisLine={false} />
                <YAxis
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
                  formatter={(value, name) => [`${Number(value).toFixed(2)}%`, String(name)]}
                />
                <Area
                  type="monotone"
                  dataKey="no_action_inflation_pct"
                  name="No-action"
                  stroke="#c48b2b"
                  strokeWidth={2.2}
                  fill="url(#fillInflationDanger)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="optimized_inflation_pct"
                  name="Optimized"
                  stroke="#1c5f71"
                  strokeWidth={2.6}
                  fill="url(#fillInflationSafe)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="chart-legend" style={{ paddingBottom: 16 }}>
        <span className="legend-item legend-item--danger">No-action</span>
        <span className="legend-item legend-item--safe">Optimized</span>
      </div>
    </section>
  )
}
