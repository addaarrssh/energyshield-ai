import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertTriangle,
  BarChart3,
  ClipboardCheck,
  Download,
  FileText,
  Gauge,
  Globe2,
  Map,
  Menu,
  Route,
  Shield,
  Target,
  X,
} from "lucide-react"
import { loadDashboard } from "./api"
import { ActionPlan } from "./components/ActionPlan"
import { DemoReadiness } from "./components/DemoReadiness"
import { EconomicCascade } from "./components/EconomicCascade"
import { EvidenceLedger } from "./components/EvidenceLedger"
import { ImpactTimeline } from "./components/ImpactTimeline"
import { MetricCard } from "./components/MetricCard"
import { ModelAssumptions } from "./components/ModelAssumptions"
import { RefineryMatrix } from "./components/RefineryMatrix"
import { ScenarioController } from "./components/ScenarioController"
import { SignalStack } from "./components/SignalStack"
import { SprReserve } from "./components/SprReserve"
import { WorldSupplyMap } from "./components/WorldSupplyMap"
import type { DashboardData, ScenarioRequest, SignalsData } from "./types"
import "./App.css"

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000"

type View = "command" | "network" | "response" | "evidence" | "readiness"

const defaultScenario: ScenarioRequest = {
  disruption_severity: 50,
  duration_days: 30,
  demand_stress: 0,
}

const navItems: Array<{ id: View; label: string; icon: typeof Activity }> = [
  { id: "command", label: "Command", icon: Gauge },
  { id: "network", label: "Network", icon: Map },
  { id: "response", label: "Response", icon: Route },
  { id: "evidence", label: "Evidence", icon: FileText },
  { id: "readiness", label: "Readiness", icon: ClipboardCheck },
]

function statusTone(score: number): "critical" | "watch" | "stable" {
  if (score >= 75) {
    return "critical"
  }
  if (score >= 45) {
    return "watch"
  }
  return "stable"
}

function downloadSnapshot(data: DashboardData) {
  const payload = {
    exported_at: new Date().toISOString(),
    product: "EnergyShield AI",
    scenario: data.simulation.scenario,
    simulation: data.simulation,
    evidence: data.evidence.sources,
    dataset: data.network.metadata,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = `energyshield-${data.simulation.scenario_id}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

function App() {
  const [scenario, setScenario] = useState<ScenarioRequest>(defaultScenario)
  const [dashboard, setDashboard] = useState<DashboardData | null>(null)
  const [activeView, setActiveView] = useState<View>("command")
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isRunning, setIsRunning] = useState(false)

  useEffect(() => {
    let mounted = true
    setIsLoading(true)
    loadDashboard(defaultScenario)
      .then((data) => {
        if (mounted) {
          setDashboard(data)
        }
      })
      .finally(() => {
        if (mounted) {
          setIsLoading(false)
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const dashboardMode = dashboard?.mode
  useEffect(() => {
    if (dashboardMode !== "live") {
      return
    }
    const interval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE}/api/signals/live`)
        if (response.ok) {
          const liveSignals = (await response.json()) as SignalsData
          setDashboard((prev) => (prev ? { ...prev, signals: liveSignals } : prev))
        }
      } catch {
      }
    }, 10_000)
    return () => clearInterval(interval)
  }, [dashboardMode])

  const tone = dashboard ? statusTone(dashboard.simulation.risk_score.value) : "watch"
  const viewTitle = useMemo(() => {
    if (activeView === "network") {
      return "Geospatial Supply Twin"
    }
    if (activeView === "response") {
      return "Optimized Response Plan"
    }
    if (activeView === "evidence") {
      return "Evidence and Assumptions"
    }
    if (activeView === "readiness") {
      return "Demo Readiness"
    }
    return "Energy Resilience Command Centre"
  }, [activeView])

  async function runCurrentScenario() {
    setIsRunning(true)
    const data = await loadDashboard(scenario)
    setDashboard(data)
    setIsRunning(false)
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar--open" : ""}`}>
        <div className="brand-block">
          <div className="brand-mark">
            <Shield size={24} />
          </div>
          <div>
            <strong>EnergyShield AI</strong>
            <span>Supply Chain Resilience</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <button
                className={activeView === item.id ? "nav-item nav-item--active" : "nav-item"}
                type="button"
                key={item.id}
                onClick={() => {
                  setActiveView(item.id)
                  setMobileNavOpen(false)
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="sidebar-card">
          <p>Dataset</p>
          <strong>{dashboard?.network.metadata.as_of ?? "Loading"}</strong>
          <span>{dashboard?.mode === "live" ? "FastAPI optimizer" : "Offline demo"}</span>
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <button className="icon-button mobile-menu" type="button" onClick={() => setMobileNavOpen(true)}>
            <Menu size={20} />
          </button>
          <div>
            <p className="eyebrow">Q2 AI-Driven Energy Supply Chain Resilience</p>
            <h1>{viewTitle}</h1>
          </div>
          <div className="topbar-actions">
            {dashboard && (
              <div className={`system-status system-status--${tone}`}>
                <span />
                {tone === "critical" ? "Critical risk" : tone === "watch" ? "Watch" : "Stable"}
              </div>
            )}
            <button
              className="secondary-action"
              type="button"
              disabled={!dashboard}
              onClick={() => dashboard && downloadSnapshot(dashboard)}
            >
              <Download size={17} />
              Export snapshot
            </button>
          </div>
          <button
            className={mobileNavOpen ? "icon-button mobile-close mobile-close--visible" : "icon-button mobile-close"}
            type="button"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={20} />
          </button>
        </header>

        {isLoading || !dashboard ? (
          <section className="loading-panel">
            <Activity className="spin" size={28} />
            <strong>Loading EnergyShield AI</strong>
          </section>
        ) : (
          <>
            <section className="metric-strip">
              <MetricCard icon={AlertTriangle} intent="risk" label="Risk score" metric={dashboard.simulation.risk_score} />
              <MetricCard icon={Gauge} intent="neutral" label="Days to deficit" metric={dashboard.simulation.days_to_deficit} />
              <MetricCard icon={Target} intent="good" label="Refinery utilization" metric={dashboard.simulation.refinery_utilization} />
              <MetricCard icon={BarChart3} intent="cost" label="Procurement cost" metric={dashboard.simulation.procurement_cost} />
            </section>

            {activeView === "command" && (
              <div className="dashboard-grid">
                <WorldSupplyMap network={dashboard.network} simulation={dashboard.simulation} />
                <ScenarioController
                  scenario={scenario}
                  running={isRunning}
                  onChange={setScenario}
                  onRun={runCurrentScenario}
                />
                <SignalStack data={dashboard.signals} />
                <ImpactTimeline points={dashboard.simulation.timeline} />
                <EconomicCascade points={dashboard.simulation.timeline} impact={dashboard.simulation.economic_impact} />
                <RefineryMatrix impacts={dashboard.simulation.refinery_impacts} />
                <ActionPlan actions={dashboard.simulation.actions} />
                <SprReserve schedule={dashboard.simulation.spr_schedule} />
                <ModelAssumptions
                  assumptions={dashboard.simulation.assumptions}
                  confidence={dashboard.simulation.model_confidence}
                  mode={dashboard.mode}
                />
              </div>
            )}

            {activeView === "network" && (
              <div className="dashboard-grid dashboard-grid--network">
                <WorldSupplyMap network={dashboard.network} simulation={dashboard.simulation} />
                <RefineryMatrix impacts={dashboard.simulation.refinery_impacts} />
                <SprReserve schedule={dashboard.simulation.spr_schedule} />
                <SignalStack data={dashboard.signals} />
              </div>
            )}

            {activeView === "response" && (
              <div className="dashboard-grid dashboard-grid--response">
                <ScenarioController
                  scenario={scenario}
                  running={isRunning}
                  onChange={setScenario}
                  onRun={runCurrentScenario}
                />
                <ActionPlan actions={dashboard.simulation.actions} />
                <EconomicCascade points={dashboard.simulation.timeline} impact={dashboard.simulation.economic_impact} />
                <ImpactTimeline points={dashboard.simulation.timeline} />
                <ModelAssumptions
                  assumptions={dashboard.simulation.assumptions}
                  confidence={dashboard.simulation.model_confidence}
                  mode={dashboard.mode}
                />
              </div>
            )}

            {activeView === "evidence" && (
              <div className="dashboard-grid dashboard-grid--evidence">
                <EvidenceLedger evidence={dashboard.evidence} />
                <ModelAssumptions
                  assumptions={dashboard.simulation.assumptions}
                  confidence={dashboard.simulation.model_confidence}
                  mode={dashboard.mode}
                />
                <SignalStack data={dashboard.signals} />
                <section className="panel national-panel">
                  <div className="panel__header">
                    <div>
                      <p className="eyebrow">National context</p>
                      <h2>India crude exposure</h2>
                    </div>
                    <Globe2 size={20} />
                  </div>
                  <div className="national-stats">
                    <div>
                      <span>Crude imports</span>
                      <strong>{dashboard.network.national_context.crude_imports_kbpd.toLocaleString()} kbpd</strong>
                    </div>
                    <div>
                      <span>Hormuz exposure</span>
                      <strong>{Math.round(dashboard.network.national_context.hormuz_exposure_share * 100)}%</strong>
                    </div>
                    <div>
                      <span>Refining capacity</span>
                      <strong>{dashboard.network.national_context.installed_refining_capacity_mmtpa.toFixed(3)} MMT/year</strong>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {activeView === "readiness" && <DemoReadiness dashboard={dashboard} />}
          </>
        )}
      </main>
    </div>
  )
}

export default App
