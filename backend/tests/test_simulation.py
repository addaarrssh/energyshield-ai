from app.data_loader import network_data
from app.models import ScenarioRequest
from app.simulation import BARRELS_PER_METRIC_TON, run_simulation


def test_zero_disruption_requires_no_emergency_action():
    result = run_simulation(ScenarioRequest(disruption_severity=0, duration_days=30))
    assert result.selected_network_disruption_kbpd == 0
    assert result.actions == []
    assert result.refinery_utilization.value == 100


def test_higher_severity_increases_unmitigated_shock():
    low = run_simulation(ScenarioRequest(disruption_severity=25, duration_days=30))
    high = run_simulation(ScenarioRequest(disruption_severity=75, duration_days=30))
    assert high.selected_network_disruption_kbpd > low.selected_network_disruption_kbpd
    assert high.risk_score.value > low.risk_score.value


def test_supplier_allocations_respect_capacity():
    result = run_simulation(ScenarioRequest(disruption_severity=80, duration_days=30))
    network = network_data()
    for supplier in network["alternative_suppliers"]:
        allocated = sum(
            action.allocation_kbpd
            for action in result.actions
            if action.action_type == "reroute" and action.source == supplier["name"]
        )
        assert allocated <= supplier["available_kbpd"] + 0.2


def test_spr_releases_respect_assumed_available_stock():
    duration = 60
    result = run_simulation(ScenarioRequest(disruption_severity=100, duration_days=duration))
    network = network_data()
    for site in network["spr_sites"]:
        released = sum(
            row.volume_million_barrels for row in result.spr_schedule if row.site_id == site["id"]
        )
        available = site["capacity_mmt"] * site["available_fraction_assumption"] * BARRELS_PER_METRIC_TON
        assert released <= available + 0.05


def test_every_action_is_explainable_and_compatible():
    result = run_simulation(ScenarioRequest(disruption_severity=50, duration_days=30))
    assert result.actions
    for action in result.actions:
        assert action.rationale
        assert action.compatibility_score > 0


def test_economic_cascade_is_returned():
    result = run_simulation(ScenarioRequest(disruption_severity=50, duration_days=30))
    assert result.economic_impact.no_action_fuel_hike_pct > 0
    assert result.economic_impact.optimized_fuel_hike_pct >= 0
    assert result.timeline[-1].no_action_fuel_price_index >= 100
    assert result.timeline[-1].optimized_fuel_price_index >= 100
