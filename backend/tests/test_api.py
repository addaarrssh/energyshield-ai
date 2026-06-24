from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_simulation_endpoint_returns_actions():
    response = client.post(
        "/api/simulate",
        json={"disruption_severity": 50, "duration_days": 30, "demand_stress": 0},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["scenario_id"].startswith("HORMUZ-")
    assert body["actions"]
    assert body["refinery_utilization"]["value"] >= body["refinery_utilization"]["baseline"]
    assert "economic_impact" in body


def test_live_signals_endpoint_returns_simulated_updates():
    response = client.get("/api/signals/live")
    assert response.status_code == 200
    body = response.json()
    assert body["mode"] == "live simulation"
    assert body["signals"]
    assert all(40 <= signal["confidence"] <= 99 for signal in body["signals"])
