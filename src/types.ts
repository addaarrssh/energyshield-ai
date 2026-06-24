export type Severity = "low" | "medium" | "high"
export type ActionType = "reroute" | "spr_release"

export interface ScenarioRequest {
  disruption_severity: number
  duration_days: number
  demand_stress: number
}

export interface Metric {
  value: number
  unit: string
  baseline: number | null
  direction: "up" | "down" | "flat"
}

export interface Action {
  rank: number
  action_type: ActionType
  source: string
  destination: string
  crude_grade: string
  allocation_kbpd: number
  allocation_million_barrels: number
  compatibility_score: number
  decision_score: number
  incremental_cost_usd_per_bbl: number
  eta_days: number
  route_risk: number
  rationale: string
}

export interface RefineryImpact {
  refinery_id: string
  name: string
  baseline_demand_kbpd: number
  disrupted_kbpd: number
  mitigated_kbpd: number
  remaining_deficit_kbpd: number
  utilization_no_action: number
  utilization_optimized: number
}

export interface SprSchedule {
  site_id: string
  site: string
  release_kbpd: number
  duration_days: number
  volume_million_barrels: number
  capacity_used_percent: number
  destination: string
}

export interface TimelinePoint {
  day: number
  no_action_utilization: number
  optimized_utilization: number
  no_action_inventory_days: number
  optimized_inventory_days: number
  no_action_fuel_price_index: number
  optimized_fuel_price_index: number
  no_action_inflation_pct: number
  optimized_inflation_pct: number
}

export interface EconomicImpact {
  no_action_fuel_hike_pct: number
  optimized_fuel_hike_pct: number
  no_action_transport_inflation_pct: number
  optimized_transport_inflation_pct: number
  estimated_gdp_drag_bps: number
  consumer_cost_increase_usd_m: number
}

export interface SimulationResponse {
  scenario_id: string
  generated_at: string
  scenario: ScenarioRequest
  risk_score: Metric
  days_to_deficit: Metric
  crude_shortfall: Metric
  refinery_utilization: Metric
  procurement_cost: Metric
  reserve_days_preserved: Metric
  national_exposure_kbpd: number
  selected_network_demand_kbpd: number
  selected_network_disruption_kbpd: number
  selected_network_remaining_deficit_kbpd: number
  actions: Action[]
  refinery_impacts: RefineryImpact[]
  spr_schedule: SprSchedule[]
  timeline: TimelinePoint[]
  economic_impact: EconomicImpact
  model_confidence: number
  assumptions: string[]
}

export interface GeoPoint {
  id: string
  name: string
  lat: number
  lon: number
}

export interface Chokepoint extends GeoPoint {
  flow_mbd_1h25: number
}

export interface Refinery extends GeoPoint {
  company: string
  capacity_mmtpa: number
  baseline_demand_kbpd: number
  hormuz_exposure_share: number
  inventory_days: number
  api_min: number
  api_max: number
  sulfur_max: number
}

export interface SprSite extends GeoPoint {
  capacity_mmt: number
  available_fraction_assumption: number
  max_draw_kbpd: number
  connected_refineries: string[]
}

export interface AlternativeSupplier extends GeoPoint {
  origin: string
  crude_grade: string
  api_gravity: number
  sulfur_pct: number
  available_kbpd: number
  incremental_cost_usd_per_bbl: number
  eta_days: number
  route_risk: number
  reliability: number
}

export interface NetworkData {
  metadata: {
    dataset_name: string
    as_of: string
    scope: string
    disclosure: string
  }
  national_context: {
    crude_imports_kbpd: number
    hormuz_exposure_share: number
    installed_refining_capacity_mmtpa: number
  }
  chokepoints: Chokepoint[]
  ports: GeoPoint[]
  refineries: Refinery[]
  spr_sites: SprSite[]
  alternative_suppliers: AlternativeSupplier[]
  model_defaults: {
    baseline_inventory_days: number
    spr_bridge_days: number
    spr_handling_cost_usd_per_bbl: number
    ad_hoc_spot_premium_usd_per_bbl: number
  }
}

export interface SignalItem {
  id: string
  type: string
  title: string
  change: string
  severity: Severity
  confidence: number
  status: string
}

export interface SignalsData {
  as_of: string
  mode: string
  signals: SignalItem[]
}

export interface EvidenceSource {
  id: string
  type: "Observed" | "Assumption"
  publisher: string
  title: string
  url: string
  published: string
  supports: string
  reliability: "High" | "Medium" | "Low"
}

export interface EvidenceData {
  as_of: string
  sources: EvidenceSource[]
}

export interface DashboardData {
  network: NetworkData
  signals: SignalsData
  evidence: EvidenceData
  simulation: SimulationResponse
  mode: "live" | "demo"
}
