import { simulateFallback } from "./data/fallbackSimulation"
import type { DashboardData, EvidenceData, NetworkData, ScenarioRequest, SignalsData, SimulationResponse } from "./types"

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000"

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`)
  }
  return (await response.json()) as T
}

async function loadFromApi(scenario: ScenarioRequest): Promise<DashboardData> {
  const [network, signals, evidence, simulation] = await Promise.all([
    fetchJson<NetworkData>(`${API_BASE}/api/network`),
    fetchJson<SignalsData>(`${API_BASE}/api/signals`),
    fetchJson<EvidenceData>(`${API_BASE}/api/evidence`),
    fetchJson<SimulationResponse>(`${API_BASE}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scenario),
    }),
  ])

  return { network, signals, evidence, simulation, mode: "live" }
}

async function loadFromDemo(scenario: ScenarioRequest): Promise<DashboardData> {
  const [network, signals, evidence] = await Promise.all([
    fetchJson<NetworkData>("/demo/network.json"),
    fetchJson<SignalsData>("/demo/signals.json"),
    fetchJson<EvidenceData>("/demo/sources.json"),
  ])
  return {
    network,
    signals,
    evidence,
    simulation: simulateFallback(network, scenario),
    mode: "demo",
  }
}

export async function loadDashboard(scenario: ScenarioRequest): Promise<DashboardData> {
  try {
    return await loadFromApi(scenario)
  } catch {
    return loadFromDemo(scenario)
  }
}

export async function runScenario(scenario: ScenarioRequest, network: NetworkData): Promise<SimulationResponse> {
  try {
    return await fetchJson<SimulationResponse>(`${API_BASE}/api/simulate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(scenario),
    })
  } catch {
    return simulateFallback(network, scenario)
  }
}
