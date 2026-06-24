from __future__ import annotations

from datetime import UTC, datetime
from hashlib import sha1

import pulp

from .data_loader import network_data
from .models import (
    Action,
    EconomicImpact,
    Metric,
    RefineryImpact,
    ScenarioRequest,
    SimulationResponse,
    SprSchedule,
    TimelinePoint,
)


BARRELS_PER_METRIC_TON = 7.33
UNMET_PENALTY_USD_PER_BBL = 180


def _compatibility(refinery: dict, api: float, sulfur: float) -> int:
    if not (
        refinery["api_min"] <= api <= refinery["api_max"]
        and sulfur <= refinery["sulfur_max"]
    ):
        return 0

    api_mid = (refinery["api_min"] + refinery["api_max"]) / 2
    api_half_range = max((refinery["api_max"] - refinery["api_min"]) / 2, 1)
    api_score = max(0, 1 - abs(api - api_mid) / api_half_range)
    sulfur_score = max(0, 1 - sulfur / refinery["sulfur_max"])
    return round(72 + 18 * api_score + 10 * sulfur_score)


def _scenario_id(request: ScenarioRequest) -> str:
    payload = f"{request.disruption_severity}:{request.duration_days}:{request.demand_stress}"
    return f"HORMUZ-{sha1(payload.encode()).hexdigest()[:8].upper()}"


def _decision_score(supplier: dict, compatibility: int) -> int:
    cost_score = max(0, 100 - supplier["incremental_cost_usd_per_bbl"] / 5 * 100)
    eta_score = max(0, 100 - supplier["eta_days"] / 30 * 100)
    security_score = 100 - supplier["route_risk"]
    return round(
        compatibility * 0.35
        + cost_score * 0.25
        + eta_score * 0.20
        + security_score * 0.20
    )


def run_simulation(request: ScenarioRequest) -> SimulationResponse:
    data = network_data()
    severity = request.disruption_severity / 100
    demand_multiplier = 1 + request.demand_stress / 100
    duration = request.duration_days
    refineries = data["refineries"]
    suppliers = data["alternative_suppliers"]
    spr_sites = data["spr_sites"]

    demand = {
        refinery["id"]: refinery["baseline_demand_kbpd"] * demand_multiplier
        for refinery in refineries
    }
    disrupted = {
        refinery["id"]: demand[refinery["id"]]
        * refinery["hormuz_exposure_share"]
        * severity
        for refinery in refineries
    }

    problem = pulp.LpProblem("energyshield_supply_mitigation", pulp.LpMinimize)
    supplier_allocations: dict[tuple[str, str], pulp.LpVariable] = {}
    unmet: dict[str, pulp.LpVariable] = {}

    for refinery in refineries:
        refinery_id = refinery["id"]
        unmet[refinery_id] = pulp.LpVariable(f"unmet_{refinery_id}", lowBound=0)
        for supplier in suppliers:
            score = _compatibility(refinery, supplier["api_gravity"], supplier["sulfur_pct"])
            if score:
                supplier_allocations[(supplier["id"], refinery_id)] = pulp.LpVariable(
                    f"supplier_{supplier['id']}_{refinery_id}", lowBound=0
                )
    cost_terms = []
    for (supplier_id, refinery_id), variable in supplier_allocations.items():
        supplier = next(item for item in suppliers if item["id"] == supplier_id)
        refinery = next(item for item in refineries if item["id"] == refinery_id)
        score = _compatibility(refinery, supplier["api_gravity"], supplier["sulfur_pct"])
        generalized_cost = (
            supplier["incremental_cost_usd_per_bbl"]
            + supplier["eta_days"] * 0.08
            + supplier["route_risk"] * 0.04
            + (100 - supplier["reliability"]) * 0.02
            + (100 - score) * 0.03
        )
        cost_terms.append(variable * generalized_cost)
    cost_terms.extend(variable * UNMET_PENALTY_USD_PER_BBL for variable in unmet.values())
    problem += pulp.lpSum(cost_terms)

    for supplier in suppliers:
        relevant = [
            variable
            for (supplier_id, _), variable in supplier_allocations.items()
            if supplier_id == supplier["id"]
        ]
        if relevant:
            problem += pulp.lpSum(relevant) <= supplier["available_kbpd"]

    for refinery in refineries:
        refinery_id = refinery["id"]
        inbound = [
            variable
            for (_, destination), variable in supplier_allocations.items()
            if destination == refinery_id
        ]
        problem += pulp.lpSum(inbound) + unmet[refinery_id] == disrupted[refinery_id]

    problem.solve(pulp.PULP_CBC_CMD(msg=False))
    if problem.status != pulp.LpStatusOptimal:
        raise RuntimeError("The mitigation model did not reach an optimal solution")

    actions: list[Action] = []
    mitigated_by_refinery = {refinery["id"]: 0.0 for refinery in refineries}
    action_rows: list[dict] = []

    for (supplier_id, refinery_id), variable in supplier_allocations.items():
        allocation = float(variable.value() or 0)
        if allocation < 0.1:
            continue
        supplier = next(item for item in suppliers if item["id"] == supplier_id)
        refinery = next(item for item in refineries if item["id"] == refinery_id)
        score = _compatibility(refinery, supplier["api_gravity"], supplier["sulfur_pct"])
        mitigated_by_refinery[refinery_id] += allocation
        action_rows.append(
            {
                "action_type": "reroute",
                "source": supplier["name"],
                "destination": refinery["name"],
                "crude_grade": supplier["crude_grade"],
                "allocation_kbpd": allocation,
                "compatibility_score": score,
                "decision_score": _decision_score(supplier, score),
                "incremental_cost_usd_per_bbl": supplier["incremental_cost_usd_per_bbl"],
                "eta_days": supplier["eta_days"],
                "route_risk": supplier["route_risk"],
                "rationale": (
                    f"Allocate {allocation:.0f} kbpd of {supplier['crude_grade']} to "
                    f"{refinery['name']}; the grade scores {score}/100 against its API and sulfur envelope."
                ),
            }
        )

    bridge_days = min(data["model_defaults"]["spr_bridge_days"], duration)
    bridge_problem = pulp.LpProblem("energyshield_spr_bridge", pulp.LpMinimize)
    spr_allocations: dict[tuple[str, str], pulp.LpVariable] = {}
    bridge_unmet: dict[str, pulp.LpVariable] = {}
    for refinery in refineries:
        refinery_id = refinery["id"]
        bridge_unmet[refinery_id] = pulp.LpVariable(f"bridge_unmet_{refinery_id}", lowBound=0)
        for site in spr_sites:
            if refinery_id in site["connected_refineries"]:
                spr_allocations[(site["id"], refinery_id)] = pulp.LpVariable(
                    f"bridge_{site['id']}_{refinery_id}", lowBound=0
                )
    bridge_problem += (
        pulp.lpSum(bridge_unmet.values()) * UNMET_PENALTY_USD_PER_BBL
        + pulp.lpSum(spr_allocations.values())
        * data["model_defaults"]["spr_handling_cost_usd_per_bbl"]
    )
    for site in spr_sites:
        relevant = [
            variable
            for (site_id, _), variable in spr_allocations.items()
            if site_id == site["id"]
        ]
        if relevant:
            stock_limited_kbpd = (
                site["capacity_mmt"]
                * site["available_fraction_assumption"]
                * BARRELS_PER_METRIC_TON
                * 1000
                / bridge_days
            )
            bridge_problem += pulp.lpSum(relevant) <= min(site["max_draw_kbpd"], stock_limited_kbpd)
    for refinery in refineries:
        refinery_id = refinery["id"]
        inbound = [
            variable
            for (_, destination), variable in spr_allocations.items()
            if destination == refinery_id
        ]
        bridge_problem += pulp.lpSum(inbound) + bridge_unmet[refinery_id] == disrupted[refinery_id]
    bridge_problem.solve(pulp.PULP_CBC_CMD(msg=False))
    if bridge_problem.status != pulp.LpStatusOptimal:
        raise RuntimeError("The SPR bridge model did not reach an optimal solution")

    spr_rows: list[SprSchedule] = []
    for (site_id, refinery_id), variable in spr_allocations.items():
        allocation = float(variable.value() or 0)
        if allocation < 0.1:
            continue
        site = next(item for item in spr_sites if item["id"] == site_id)
        refinery = next(item for item in refineries if item["id"] == refinery_id)
        volume_million_barrels = allocation * bridge_days / 1000
        available_million_barrels = (
            site["capacity_mmt"] * site["available_fraction_assumption"] * BARRELS_PER_METRIC_TON
        )
        spr_rows.append(
            SprSchedule(
                site_id=site_id,
                site=site["name"],
                release_kbpd=round(allocation, 1),
                duration_days=bridge_days,
                volume_million_barrels=round(volume_million_barrels, 2),
                capacity_used_percent=round(100 * volume_million_barrels / available_million_barrels, 1),
                destination=refinery["name"],
            )
        )
        action_rows.append(
            {
                "action_type": "spr_release",
                "source": site["name"],
                "destination": refinery["name"],
                "crude_grade": "Strategic reserve blend",
                "allocation_kbpd": allocation,
                "compatibility_score": 100,
                "decision_score": 96,
                "incremental_cost_usd_per_bbl": data["model_defaults"]["spr_handling_cost_usd_per_bbl"],
                "eta_days": 1,
                "route_risk": 5,
                "rationale": (
                f"Bridge {refinery['name']} for {bridge_days} days from {site['name']} while rerouted cargoes arrive."
                ),
            }
        )

    action_rows.sort(
        key=lambda item: (
            item["eta_days"],
            item["incremental_cost_usd_per_bbl"],
            -item["compatibility_score"],
        )
    )
    for rank, row in enumerate(action_rows, 1):
        actions.append(
            Action(
                rank=rank,
                allocation_million_barrels=round(row["allocation_kbpd"] * duration / 1000, 2),
                allocation_kbpd=round(row["allocation_kbpd"], 1),
                **{key: value for key, value in row.items() if key != "allocation_kbpd"},
            )
        )

    impacts: list[RefineryImpact] = []
    total_demand = sum(demand.values())
    total_disrupted = sum(disrupted.values())
    total_remaining = 0.0
    for refinery in refineries:
        refinery_id = refinery["id"]
        remaining = max(0, disrupted[refinery_id] - mitigated_by_refinery[refinery_id])
        total_remaining += remaining
        impacts.append(
            RefineryImpact(
                refinery_id=refinery_id,
                name=refinery["name"],
                baseline_demand_kbpd=round(demand[refinery_id], 1),
                disrupted_kbpd=round(disrupted[refinery_id], 1),
                mitigated_kbpd=round(mitigated_by_refinery[refinery_id], 1),
                remaining_deficit_kbpd=round(remaining, 1),
                utilization_no_action=round(100 * (demand[refinery_id] - disrupted[refinery_id]) / demand[refinery_id], 1),
                utilization_optimized=round(100 * (demand[refinery_id] - remaining) / demand[refinery_id], 1),
            )
        )

    no_action_utilization = 100 * (total_demand - total_disrupted) / total_demand
    optimized_utilization = 100 * (total_demand - total_remaining) / total_demand
    procurement_cost_m = sum(
        action.allocation_kbpd
        * duration
        * action.incremental_cost_usd_per_bbl
        / 1000
        for action in actions
        if action.action_type == "reroute"
    )
    ad_hoc_cost_m = total_disrupted * duration * data["model_defaults"]["ad_hoc_spot_premium_usd_per_bbl"] / 1000
    days_to_deficit = max(1, data["model_defaults"]["baseline_inventory_days"] - 0.26 * request.disruption_severity)
    risk_score = min(99, 20 + request.disruption_severity * 1.2 + duration * 0.15)
    national_exposure = data["national_context"]["crude_imports_kbpd"] * data["national_context"]["hormuz_exposure_share"] * severity
    total_available_spr_mb = sum(
        site["capacity_mmt"] * site["available_fraction_assumption"] * BARRELS_PER_METRIC_TON
        for site in spr_sites
    )
    total_spr_used_mb = sum(row.volume_million_barrels for row in spr_rows)
    reserve_days = 16 * max(0, 1 - total_spr_used_mb / max(total_available_spr_mb, 1))

    no_action_deficit_share = total_disrupted / max(total_demand, 1)
    optimized_deficit_share = total_remaining / max(total_demand, 1)
    no_action_fuel_hike = no_action_deficit_share * 35
    optimized_fuel_hike = optimized_deficit_share * 35
    no_action_transport_inflation = no_action_fuel_hike * 0.60
    optimized_transport_inflation = optimized_fuel_hike * 0.60
    gdp_drag_bps = round(no_action_fuel_hike * 2, 1)
    daily_fuel_spend_usd_m = 420
    consumer_cost_no_action = daily_fuel_spend_usd_m * (no_action_fuel_hike / 100) * duration
    consumer_cost_optimized = daily_fuel_spend_usd_m * (optimized_fuel_hike / 100) * duration
    consumer_cost_saved = consumer_cost_no_action - consumer_cost_optimized

    timeline: list[TimelinePoint] = []
    for day in range(0, duration + 1):
        no_action_progress = max(0, day - days_to_deficit) / max(duration - days_to_deficit, 1)
        optimized_progress = day / duration
        na_fuel = round(100 + no_action_progress * no_action_fuel_hike, 1)
        opt_fuel = round(100 + optimized_progress * optimized_fuel_hike, 1)
        na_inflation = round(no_action_progress * no_action_transport_inflation, 2)
        opt_inflation = round(optimized_progress * optimized_transport_inflation, 2)
        timeline.append(
            TimelinePoint(
                day=day,
                no_action_utilization=round(max(no_action_utilization, 100 - no_action_progress * (100 - no_action_utilization)), 1),
                optimized_utilization=round(100 - optimized_progress * (100 - optimized_utilization), 1),
                no_action_inventory_days=round(max(0, days_to_deficit - day), 1),
                optimized_inventory_days=round(max(0, days_to_deficit + reserve_days - day * 0.55), 1),
                no_action_fuel_price_index=na_fuel,
                optimized_fuel_price_index=opt_fuel,
                no_action_inflation_pct=na_inflation,
                optimized_inflation_pct=opt_inflation,
            )
        )

    return SimulationResponse(
        scenario_id=_scenario_id(request),
        generated_at=datetime.now(UTC).isoformat(),
        scenario=request,
        risk_score=Metric(value=round(risk_score), unit="/100", baseline=20, direction="up"),
        days_to_deficit=Metric(value=round(days_to_deficit, 1), unit="days", baseline=24, direction="down"),
        crude_shortfall=Metric(value=round(total_disrupted, 1), unit="kbpd", baseline=0, direction="up"),
        refinery_utilization=Metric(value=round(optimized_utilization, 1), unit="%", baseline=round(no_action_utilization, 1), direction="up"),
        procurement_cost=Metric(value=round(procurement_cost_m, 1), unit="$M", baseline=round(ad_hoc_cost_m, 1), direction="down"),
        reserve_days_preserved=Metric(value=round(reserve_days, 1), unit="days", baseline=0, direction="up"),
        national_exposure_kbpd=round(national_exposure, 1),
        selected_network_demand_kbpd=round(total_demand, 1),
        selected_network_disruption_kbpd=round(total_disrupted, 1),
        selected_network_remaining_deficit_kbpd=round(total_remaining, 1),
        actions=actions,
        refinery_impacts=impacts,
        spr_schedule=spr_rows,
        timeline=timeline,
        economic_impact=EconomicImpact(
            no_action_fuel_hike_pct=round(no_action_fuel_hike, 1),
            optimized_fuel_hike_pct=round(optimized_fuel_hike, 1),
            no_action_transport_inflation_pct=round(no_action_transport_inflation, 1),
            optimized_transport_inflation_pct=round(optimized_transport_inflation, 1),
            estimated_gdp_drag_bps=gdp_drag_bps,
            consumer_cost_increase_usd_m=round(consumer_cost_saved, 1),
        ),
        model_confidence=78,
        assumptions=[
            "The 40-45% Hormuz exposure is applied as a national scenario parameter; refinery-level exposure is illustrative.",
            "SPR cavern capacity is sourced, while usable stock fraction and daily draw limits are explicit scenario assumptions.",
            "Alternative cargo availability, premiums, transit times, and crude assays are bounded MVP assumptions, not live bids.",
            "The optimizer minimizes unmet refinery demand first and incremental landed cost second.",
            "Downstream fuel price and inflation projections use simplified elasticity coefficients.",
        ],
    )
