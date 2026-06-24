from typing import Literal

from pydantic import BaseModel, Field


class ScenarioRequest(BaseModel):
    disruption_severity: int = Field(default=50, ge=0, le=100)
    duration_days: int = Field(default=30, ge=7, le=60)
    demand_stress: int = Field(default=0, ge=-10, le=20)


class Metric(BaseModel):
    value: float
    unit: str
    baseline: float | None = None
    direction: Literal["up", "down", "flat"] = "flat"


class Action(BaseModel):
    rank: int
    action_type: Literal["reroute", "spr_release"]
    source: str
    destination: str
    crude_grade: str
    allocation_kbpd: float
    allocation_million_barrels: float
    compatibility_score: int
    decision_score: int
    incremental_cost_usd_per_bbl: float
    eta_days: int
    route_risk: int
    rationale: str


class RefineryImpact(BaseModel):
    refinery_id: str
    name: str
    baseline_demand_kbpd: float
    disrupted_kbpd: float
    mitigated_kbpd: float
    remaining_deficit_kbpd: float
    utilization_no_action: float
    utilization_optimized: float


class SprSchedule(BaseModel):
    site_id: str
    site: str
    release_kbpd: float
    duration_days: int
    volume_million_barrels: float
    capacity_used_percent: float
    destination: str


class TimelinePoint(BaseModel):
    day: int
    no_action_utilization: float
    optimized_utilization: float
    no_action_inventory_days: float
    optimized_inventory_days: float
    no_action_fuel_price_index: float = 100.0
    optimized_fuel_price_index: float = 100.0
    no_action_inflation_pct: float = 0.0
    optimized_inflation_pct: float = 0.0


class EconomicImpact(BaseModel):
    no_action_fuel_hike_pct: float
    optimized_fuel_hike_pct: float
    no_action_transport_inflation_pct: float
    optimized_transport_inflation_pct: float
    estimated_gdp_drag_bps: float
    consumer_cost_increase_usd_m: float


class SimulationResponse(BaseModel):
    scenario_id: str
    generated_at: str
    scenario: ScenarioRequest
    risk_score: Metric
    days_to_deficit: Metric
    crude_shortfall: Metric
    refinery_utilization: Metric
    procurement_cost: Metric
    reserve_days_preserved: Metric
    national_exposure_kbpd: float
    selected_network_demand_kbpd: float
    selected_network_disruption_kbpd: float
    selected_network_remaining_deficit_kbpd: float
    actions: list[Action]
    refinery_impacts: list[RefineryImpact]
    spr_schedule: list[SprSchedule]
    timeline: list[TimelinePoint]
    economic_impact: EconomicImpact
    model_confidence: int
    assumptions: list[str]
