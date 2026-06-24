# EnergyShield AI Model Card

## Purpose

EnergyShield AI estimates the operational impact of a crude-oil supply disruption and recommends a mitigation plan for refinery continuity. The current MVP models an India-focused Strait of Hormuz disruption scenario for hackathon demonstration.

## Model Type

- Backend optimizer: linear programming model using PuLP/CBC.
- Objective: minimize unmet refinery demand first, then incremental landed cost and route penalty.
- SPR treatment: a separate short bridge model releases strategic reserves only for the early days before rerouted cargoes arrive.
- Frontend fallback: deterministic greedy simulator used only when the FastAPI backend is unavailable.

## Scenario Inputs

- Disruption severity: 0-100%.
- Duration: 7-60 days.
- Demand stress: -10% to +20%.

## Observed Data

- U.S. EIA World Oil Transit Chokepoints: Strait of Hormuz flow and bypass capacity context.
- U.S. EIA India country analysis: India crude and condensate import context.
- PPAC installed refinery capacity: national and refinery-level capacity.
- ISPRL public information and annual report: Phase-I strategic petroleum reserve locations and capacity.
- ET AI Hackathon 2026 Q2 problem statement: challenge scope and Hormuz exposure framing.

## Explicit Assumptions

- Refinery-level Hormuz exposure shares are representative scenario assumptions.
- Alternative supplier availability, ETA, route risk, reliability, crude assays, and incremental premiums are MVP assumptions.
- SPR usable stock fraction and maximum daily draw rates are MVP assumptions.
- Signal feed values are deterministic demo fixtures rather than live AIS or market data.

## Outputs

- National exposed kbpd and selected network shortfall.
- Risk score, days to deficit, optimized refinery utilization, procurement cost, and reserve days preserved.
- Ranked actions with source, destination, crude grade, allocation, ETA, compatibility score, decision score, route risk, and rationale.
- Refinery-level impact matrix.
- SPR bridge release schedule.
- No-action vs optimized utilization timeline.

## Known Limits

- The MVP is not a real trading, logistics, or national security system.
- The optimizer does not yet ingest live AIS, insurance, freight, tender, weather, or port congestion APIs.
- Crude compatibility is simplified to API gravity and sulfur envelope scoring.
- Refinery operations, contracts, sanctions, vessel availability, demurrage, and port constraints are simplified.

## Why This Is Defensible

The app separates observed evidence from assumptions, exposes the scenario controls, and returns auditable action rationales. That makes the demo easier to defend than a black-box chatbot or static dashboard.
