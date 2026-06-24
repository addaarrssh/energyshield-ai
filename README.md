# EnergyShield AI

AI-powered energy supply chain resilience for import-dependent economies. The MVP focuses on an India crude-oil shock scenario where a Strait of Hormuz disruption threatens refinery utilization, inventory days, and procurement cost.

## What It Does

EnergyShield AI turns disruption signals into an auditable response plan:

- Detects simulated AIS, insurance, diversion, and market stress signals with live-updating confidence scores.
- Models refinery-level shortfall across six representative Indian coastal refinery nodes.
- Optimizes alternative crude sourcing and short strategic reserve bridge releases using linear programming (PuLP/CBC).
- Projects downstream economic impact: retail fuel price hikes, transport inflation, and consumer cost.
- Visualises realistic nautical shipping routes on a geospatial supply twin map.
- Shows refinery impact matrix, utilization timeline, ranked action plan, and evidence ledger.
- Exports a JSON snapshot that preserves the scenario, recommendations, assumptions, and citations.

## Data Positioning

The app separates observed data from MVP assumptions.

- Observed: EIA chokepoint and India import context, PPAC installed refinery capacity, ISPRL Phase-I storage capacity.
- Assumptions: refinery-level Hormuz exposure, available alternative cargoes, crude assay compatibility, landed premiums, ETA, route risk, SPR draw limits, and demand stress.

This distinction is important for the Q2 evaluation criteria: judges need to see what is sourced, what is simulated, and what can be tested.

## Architecture

```text
energyshield-ai/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI endpoints
│   │   ├── simulation.py    # LP optimizer and SPR bridge model
│   │   ├── models.py        # Pydantic contracts
│   │   └── data_loader.py   # Data fixture loading
│   ├── data/                # Network, signal, and evidence fixtures
│   └── tests/               # Backend model/API tests
├── public/demo/             # Browser fallback fixtures
├── src/
│   ├── components/          # Command-centre UI modules
│   ├── data/                # Offline fallback simulator
│   ├── api.ts               # API client with demo fallback
│   └── App.tsx              # Dashboard composition
├── docs/
│   ├── MODEL_CARD.md
│   ├── DEMO_SCRIPT.md
│   ├── EVALUATION_MAP.md
│   ├── PITCH_DECK_OUTLINE.md
│   └── design/
└── run.sh
```

## Run Locally

```bash
./run.sh
```

Then open:

- Frontend: `http://127.0.0.1:5173`
- API docs: `http://127.0.0.1:8000/docs`

Manual service commands:

```bash
npm run api
npm run dev
```

## Verification

```bash
npm run build
npm run test:backend
```

Current backend tests cover the simulation shape, source endpoints, and optimizer behavior. The frontend build verifies TypeScript contracts and Vite production output.

## Demo Story

1. Open the Command view with the base Hormuz disruption scenario.
2. Increase severity or duration in Scenario Lab and run the optimizer.
3. Show the map shifting from disrupted Hormuz exposure to alternative source flows.
4. Compare no-action refinery utilization against the optimized plan.
5. Open Response to defend the ranked procurement and SPR actions.
6. Open Evidence to prove which numbers are observed and which are explicit assumptions.
7. Open Readiness to show the judging checklist, demo flow, and final submission tasks.

## Submission Materials

- Demo script: `docs/DEMO_SCRIPT.md`
- Evaluation mapping: `docs/EVALUATION_MAP.md`
- Pitch deck outline: `docs/PITCH_DECK_OUTLINE.md`
- Model card: `docs/MODEL_CARD.md`

## Current Readiness

- Prototype/app: **100% complete** — all views, optimizer, map, economic cascade, live signals, evidence ledger.
- Submission materials: Demo script, evaluation map, pitch outline, and model card are written.
- Remaining: Record a 2–3 minute demo video and convert the pitch outline into slides.
