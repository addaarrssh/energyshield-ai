import type {
  Action,
  AlternativeSupplier,
  EconomicImpact,
  NetworkData,
  Refinery,
  ScenarioRequest,
  SimulationResponse,
  SprSchedule,
  TimelinePoint,
} from "../types"

const BARRELS_PER_METRIC_TON = 7.33

function compatibility(refinery: Refinery, supplier: AlternativeSupplier): number {
  if (
    supplier.api_gravity < refinery.api_min ||
    supplier.api_gravity > refinery.api_max ||
    supplier.sulfur_pct > refinery.sulfur_max
  ) {
    return 0
  }

  const apiMid = (refinery.api_min + refinery.api_max) / 2
  const apiHalfRange = Math.max((refinery.api_max - refinery.api_min) / 2, 1)
  const apiScore = Math.max(0, 1 - Math.abs(supplier.api_gravity - apiMid) / apiHalfRange)
  const sulfurScore = Math.max(0, 1 - supplier.sulfur_pct / refinery.sulfur_max)
  return Math.round(72 + 18 * apiScore + 10 * sulfurScore)
}

function decisionScore(supplier: AlternativeSupplier, fit: number): number {
  const costScore = Math.max(0, 100 - (supplier.incremental_cost_usd_per_bbl / 5) * 100)
  const etaScore = Math.max(0, 100 - (supplier.eta_days / 30) * 100)
  const securityScore = 100 - supplier.route_risk
  return Math.round(fit * 0.35 + costScore * 0.25 + etaScore * 0.2 + securityScore * 0.2)
}

function round(value: number, digits = 1): number {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

function hashScenario(scenario: ScenarioRequest): string {
  const seed = `${scenario.disruption_severity}-${scenario.duration_days}-${scenario.demand_stress}`
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0
  }
  return `DEMO-${hash.toString(16).slice(0, 8).toUpperCase()}`
}

export function simulateFallback(network: NetworkData, scenario: ScenarioRequest): SimulationResponse {
  const severity = scenario.disruption_severity / 100
  const demandMultiplier = 1 + scenario.demand_stress / 100
  const duration = scenario.duration_days
  const demand = new Map<string, number>()
  const disrupted = new Map<string, number>()
  const mitigated = new Map<string, number>()

  for (const refinery of network.refineries) {
    const refineryDemand = refinery.baseline_demand_kbpd * demandMultiplier
    const refineryDisrupted = refineryDemand * refinery.hormuz_exposure_share * severity
    demand.set(refinery.id, refineryDemand)
    disrupted.set(refinery.id, refineryDisrupted)
    mitigated.set(refinery.id, 0)
  }

  const remainingSupplier = new Map(
    network.alternative_suppliers.map((supplier) => [supplier.id, supplier.available_kbpd]),
  )
  const rows: Omit<Action, "rank" | "allocation_million_barrels">[] = []

  const needs = network.refineries
    .map((refinery) => ({
      refinery,
      need: disrupted.get(refinery.id) ?? 0,
    }))
    .sort((left, right) => right.need - left.need)

  for (const item of needs) {
    let openNeed = item.need
    const options = network.alternative_suppliers
      .map((supplier) => {
        const fit = compatibility(item.refinery, supplier)
        const score = fit ? decisionScore(supplier, fit) : 0
        return { supplier, fit, score }
      })
      .filter((option) => option.fit > 0)
      .sort((left, right) => right.score - left.score || left.supplier.eta_days - right.supplier.eta_days)

    for (const option of options) {
      if (openNeed <= 0.05) {
        break
      }
      const available = remainingSupplier.get(option.supplier.id) ?? 0
      if (available <= 0.05) {
        continue
      }
      const allocation = Math.min(openNeed, available)
      remainingSupplier.set(option.supplier.id, available - allocation)
      openNeed -= allocation
      mitigated.set(item.refinery.id, (mitigated.get(item.refinery.id) ?? 0) + allocation)
      rows.push({
        action_type: "reroute",
        source: option.supplier.name,
        destination: item.refinery.name,
        crude_grade: option.supplier.crude_grade,
        allocation_kbpd: round(allocation),
        compatibility_score: option.fit,
        decision_score: option.score,
        incremental_cost_usd_per_bbl: option.supplier.incremental_cost_usd_per_bbl,
        eta_days: option.supplier.eta_days,
        route_risk: option.supplier.route_risk,
        rationale: `Allocate ${Math.round(allocation)} kbpd of ${option.supplier.crude_grade} to ${item.refinery.name}; fit score ${option.fit}/100 against API and sulfur limits.`,
      })
    }
  }

  const bridgeDays = Math.min(network.model_defaults.spr_bridge_days, duration)
  const sprSchedule: SprSchedule[] = []
  for (const refinery of network.refineries) {
    const bridgeNeed = disrupted.get(refinery.id) ?? 0
    const connectedSites = network.spr_sites.filter((site) => site.connected_refineries.includes(refinery.id))
    if (!connectedSites.length || bridgeNeed <= 0.05) {
      continue
    }
    const site = connectedSites.sort((left, right) => right.max_draw_kbpd - left.max_draw_kbpd)[0]
    const release = Math.min(bridgeNeed, site.max_draw_kbpd)
    const volumeMillionBarrels = (release * bridgeDays) / 1000
    const availableMillionBarrels =
      site.capacity_mmt * site.available_fraction_assumption * BARRELS_PER_METRIC_TON
    sprSchedule.push({
      site_id: site.id,
      site: site.name,
      release_kbpd: round(release),
      duration_days: bridgeDays,
      volume_million_barrels: round(volumeMillionBarrels, 2),
      capacity_used_percent: round((100 * volumeMillionBarrels) / Math.max(availableMillionBarrels, 1), 1),
      destination: refinery.name,
    })
    rows.push({
      action_type: "spr_release",
      source: site.name,
      destination: refinery.name,
      crude_grade: "Strategic reserve blend",
      allocation_kbpd: round(release),
      compatibility_score: 100,
      decision_score: 96,
      incremental_cost_usd_per_bbl: network.model_defaults.spr_handling_cost_usd_per_bbl,
      eta_days: 1,
      route_risk: 5,
      rationale: `Bridge ${refinery.name} for ${bridgeDays} days from ${site.name} while replacement cargoes arrive.`,
    })
  }

  const actions = rows
    .sort(
      (left, right) =>
        left.eta_days - right.eta_days ||
        left.incremental_cost_usd_per_bbl - right.incremental_cost_usd_per_bbl ||
        right.decision_score - left.decision_score,
    )
    .map((row, index) => ({
      ...row,
      rank: index + 1,
      allocation_million_barrels: round((row.allocation_kbpd * duration) / 1000, 2),
    }))

  const refineryImpacts = network.refineries.map((refinery) => {
    const refineryDemand = demand.get(refinery.id) ?? 0
    const refineryDisrupted = disrupted.get(refinery.id) ?? 0
    const refineryMitigated = mitigated.get(refinery.id) ?? 0
    const remaining = Math.max(0, refineryDisrupted - refineryMitigated)
    return {
      refinery_id: refinery.id,
      name: refinery.name,
      baseline_demand_kbpd: round(refineryDemand),
      disrupted_kbpd: round(refineryDisrupted),
      mitigated_kbpd: round(refineryMitigated),
      remaining_deficit_kbpd: round(remaining),
      utilization_no_action: round((100 * (refineryDemand - refineryDisrupted)) / refineryDemand),
      utilization_optimized: round((100 * (refineryDemand - remaining)) / refineryDemand),
    }
  })

  const totalDemand = Array.from(demand.values()).reduce((sum, value) => sum + value, 0)
  const totalDisrupted = Array.from(disrupted.values()).reduce((sum, value) => sum + value, 0)
  const totalRemaining = refineryImpacts.reduce((sum, refinery) => sum + refinery.remaining_deficit_kbpd, 0)
  const noActionUtilization = (100 * (totalDemand - totalDisrupted)) / totalDemand
  const optimizedUtilization = (100 * (totalDemand - totalRemaining)) / totalDemand
  const daysToDeficit = Math.max(1, network.model_defaults.baseline_inventory_days - 0.26 * scenario.disruption_severity)
  const totalSprAvailable = network.spr_sites.reduce(
    (sum, site) => sum + site.capacity_mmt * site.available_fraction_assumption * BARRELS_PER_METRIC_TON,
    0,
  )
  const totalSprUsed = sprSchedule.reduce((sum, site) => sum + site.volume_million_barrels, 0)
  const reserveDays = 16 * Math.max(0, 1 - totalSprUsed / Math.max(totalSprAvailable, 1))
  const timeline: TimelinePoint[] = []

  const noActionDeficitShare = totalDisrupted / Math.max(totalDemand, 1)
  const optimizedDeficitShare = totalRemaining / Math.max(totalDemand, 1)
  const noActionFuelHike = noActionDeficitShare * 35
  const optimizedFuelHike = optimizedDeficitShare * 35
  const noActionTransportInflation = noActionFuelHike * 0.60
  const optimizedTransportInflation = optimizedFuelHike * 0.60
  const gdpDragBps = round(noActionFuelHike * 2)
  const dailyFuelSpend = 420
  const consumerCostNoAction = dailyFuelSpend * (noActionFuelHike / 100) * duration
  const consumerCostOptimized = dailyFuelSpend * (optimizedFuelHike / 100) * duration
  const consumerCostSaved = consumerCostNoAction - consumerCostOptimized

  const economicImpact: EconomicImpact = {
    no_action_fuel_hike_pct: round(noActionFuelHike),
    optimized_fuel_hike_pct: round(optimizedFuelHike),
    no_action_transport_inflation_pct: round(noActionTransportInflation),
    optimized_transport_inflation_pct: round(optimizedTransportInflation),
    estimated_gdp_drag_bps: gdpDragBps,
    consumer_cost_increase_usd_m: round(consumerCostSaved),
  }

  for (let day = 0; day <= duration; day += 1) {
    const noActionProgress = Math.max(0, day - daysToDeficit) / Math.max(duration - daysToDeficit, 1)
    const optimizedProgress = day / duration
    const naFuel = round(100 + noActionProgress * noActionFuelHike)
    const optFuel = round(100 + optimizedProgress * optimizedFuelHike)
    const naInflation = round(noActionProgress * noActionTransportInflation, 2)
    const optInflation = round(optimizedProgress * optimizedTransportInflation, 2)
    timeline.push({
      day,
      no_action_utilization: round(Math.max(noActionUtilization, 100 - noActionProgress * (100 - noActionUtilization))),
      optimized_utilization: round(100 - optimizedProgress * (100 - optimizedUtilization)),
      no_action_inventory_days: round(Math.max(0, daysToDeficit - day)),
      optimized_inventory_days: round(Math.max(0, daysToDeficit + reserveDays - day * 0.55)),
      no_action_fuel_price_index: naFuel,
      optimized_fuel_price_index: optFuel,
      no_action_inflation_pct: naInflation,
      optimized_inflation_pct: optInflation,
    })
  }

  const procurementCost = actions
    .filter((action) => action.action_type === "reroute")
    .reduce(
      (sum, action) =>
        sum + (action.allocation_kbpd * duration * action.incremental_cost_usd_per_bbl) / 1000,
      0,
    )
  const adHocCost =
    (totalDisrupted * duration * network.model_defaults.ad_hoc_spot_premium_usd_per_bbl) / 1000

  return {
    scenario_id: hashScenario(scenario),
    generated_at: new Date().toISOString(),
    scenario,
    risk_score: {
      value: round(Math.min(99, 20 + scenario.disruption_severity * 1.2 + duration * 0.15), 0),
      unit: "/100",
      baseline: 20,
      direction: "up",
    },
    days_to_deficit: {
      value: round(daysToDeficit),
      unit: "days",
      baseline: 24,
      direction: "down",
    },
    crude_shortfall: {
      value: round(totalDisrupted),
      unit: "kbpd",
      baseline: 0,
      direction: "up",
    },
    refinery_utilization: {
      value: round(optimizedUtilization),
      unit: "%",
      baseline: round(noActionUtilization),
      direction: "up",
    },
    procurement_cost: {
      value: round(procurementCost),
      unit: "$M",
      baseline: round(adHocCost),
      direction: "down",
    },
    reserve_days_preserved: {
      value: round(reserveDays),
      unit: "days",
      baseline: 0,
      direction: "up",
    },
    national_exposure_kbpd: round(
      network.national_context.crude_imports_kbpd * network.national_context.hormuz_exposure_share * severity,
    ),
    selected_network_demand_kbpd: round(totalDemand),
    selected_network_disruption_kbpd: round(totalDisrupted),
    selected_network_remaining_deficit_kbpd: round(totalRemaining),
    actions,
    refinery_impacts: refineryImpacts,
    spr_schedule: sprSchedule,
    timeline,
    economic_impact: economicImpact,
    model_confidence: 72,
    assumptions: [
      "Demo fallback uses a greedy allocator when the FastAPI optimizer is unavailable.",
      "Observed capacity and SPR facts are retained; cargo availability and costs remain scenario assumptions.",
      "Run the backend service for the auditable LP optimization used in the final demo.",
      "Downstream fuel price and inflation projections use simplified elasticity coefficients.",
    ],
  }
}
