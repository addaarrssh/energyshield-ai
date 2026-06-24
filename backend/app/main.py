from __future__ import annotations

import copy
import math
import time

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .data_loader import evidence_data, network_data, signals_data
from .models import ScenarioRequest, SimulationResponse
from .simulation import run_simulation


app = FastAPI(
    title="EnergyShield AI API",
    description="Auditable Hormuz disruption simulation and mitigation optimizer.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok", "model": "energyshield-supply-mitigation-v0.1"}


@app.get("/api/network")
def network():
    return network_data()


@app.get("/api/evidence")
def evidence():
    return evidence_data()


@app.get("/api/signals")
def signals():
    return signals_data()


@app.get("/api/signals/live")
def signals_live():
    base = copy.deepcopy(signals_data())
    now = time.time()
    for i, signal in enumerate(base["signals"]):
        phase = (now / 8) + i * 1.7
        delta = math.sin(phase) * 6 + math.cos(phase * 0.7) * 3
        original = signal["confidence"]
        signal["confidence"] = max(40, min(99, round(original + delta)))
        direction = "+" if delta > 0 else ""
        signal["change"] = signal["change"].split(" vs ")[0] + f" vs 7-day baseline ({direction}{round(delta)})"
    from datetime import datetime, timezone
    base["as_of"] = datetime.now(timezone.utc).isoformat()
    base["mode"] = "live simulation"
    return base


@app.post("/api/simulate", response_model=SimulationResponse)
def simulate(request: ScenarioRequest):
    return run_simulation(request)
