# SANKET | SIH26192 prototype

AI-powered hyperlocal flash-flood forecasting and evacuation decision support for the Darjeeling, Siliguri and Jalpaiguri pilot corridors. MERN stack: MongoDB (Mongoose), Express, React (Vite), Node.

> Prototype. All hazard values are synthetic scenario replays, not a live or calibrated forecast. SANKET does not issue public evacuation orders.

## Run locally
```bash
npm run build          # installs server + client, builds client
npm start              # http://localhost:5000 (API + built UI)
```
Dev mode: `npm run dev:server` and `npm run dev:client` (Vite on :5173, proxies /api).

Set `MONGO_URI` (see `server/.env.example`) to persist alerts, audit log and field reports in MongoDB. Without it the server uses an in-memory store.

## Deploy
- **Render / Railway / Heroku:** build `npm run build`, start `npm start`, env `MONGO_URI`. `render.yaml` included.
- **Docker:** `docker build -f docker/Dockerfile -t sanket . && docker run -p 5000:5000 -e MONGO_URI=... sanket`

## What's inside
- **Engine** (`server/src/engine.js`): synthetic rainfall, SCS Curve Number runoff, linear-reservoir routing to a river stage index, separate upstream-surge (GLOF) trigger, village risk = probability x impact, Watch/Warning/Evacuate tiers with hysteresis, Dijkstra risk-weighted routing, capacity-aware shelter allocation, multilingual drafts (en/bn/hi/ne), CAP 1.2 XML.
- **API** (`/api`): `meta`, `assessment`, `route/:village`, `alerts` (generate/review/cap), `sources` (freshness toggles → degraded/restricted modes), `closures/:edge`, `reports` (volunteer ground reports), `audit`. Role via `x-role` header: viewer, volunteer, operator, approver, admin.
- **UI**: landing page, command-centre dashboard, citizen PWA (offline cache, text-to-speech).
