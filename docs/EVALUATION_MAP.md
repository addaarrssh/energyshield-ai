# Q2 Evaluation Map

This document maps EnergyShield AI to the likely judging expectations for Q2: AI-driven energy supply chain resilience.

## 1. Disruption Signal Detection

Where it appears:

- Command view: Disruption indicators panel.
- Evidence view: signal confidence and source assumptions.

Implemented:

- AIS delay signal.
- War-risk insurance signal.
- Vessel diversion signal.
- AIS-dark activity signal.
- Brent price stress signal.

Current limitation:

- Signals are deterministic demo fixtures, not live API streams.

Upgrade path:

- Add live or periodically refreshed feeds from AIS, market, freight, news, or public incident sources.

## 2. Alternative Procurement Quality

Where it appears:

- Response view: Ranked response plan.
- Backend: `backend/app/simulation.py`.

Implemented:

- Supplier allocation optimizer.
- Crude compatibility scoring using API gravity and sulfur.
- ETA, route risk, cost, reliability, and compatibility in decision score.
- SPR bridge is modeled separately from long-duration procurement.

Current limitation:

- Cargo availability, premiums, and route risk are MVP assumptions.

Upgrade path:

- Add vessel availability, refinery contract constraints, port congestion, sanctions/compliance, freight rates, and tendering logic.

## 3. Explicit and Testable Scenario Assumptions

Where it appears:

- Evidence view.
- Model card.
- README data positioning.

Implemented:

- Observed facts and assumptions are separated.
- Scenario controls expose severity, duration, and demand stress.
- Model card lists limits and known assumptions.

Current limitation:

- Assumption sensitivity is visible through sliders, but not yet exported as a full uncertainty band.

Upgrade path:

- Add Monte Carlo runs, confidence intervals, and assumption sensitivity ranking.

## 4. Geospatial Evidence Depth

Where it appears:

- Command view map.
- Network view map.

Implemented:

- Supplier origins.
- Hormuz chokepoint.
- India refinery network.
- Alternative routes.
- Disrupted route overlay.

Current limitation:

- Map routes are schematic arcs, not nautical route polylines.

Upgrade path:

- Add maritime route geometry, port nodes, canal/chokepoint alternatives, and vessel ETA routing.

## 5. Signal-to-Recommendation Response Time

Where it appears:

- Scenario Lab.
- KPI strip.
- Response view.

Implemented:

- One-click optimization from scenario input to recommendation.
- JSON export for the computed scenario.
- Backend tests verify optimizer/API behavior.

Current limitation:

- Live deployment and queue-based ingestion are not included in the MVP.

Upgrade path:

- Add scheduled signal refresh, alert thresholds, and notification workflows.

## Judge Answer

If asked "what is actually AI here?", answer:

EnergyShield AI uses optimization and decision intelligence rather than a generic chatbot. It fuses signals, source-backed assumptions, refinery constraints, crude compatibility, route risk, ETA, cost, and reserve capacity into a ranked mitigation plan.
