# AutoResolve AI

AutoResolve AI is a React/Vite incident management interface backed by an Express API. The backend owns incident processing, runbooks, approvals, simulated remediation, telemetry, and persisted state.

## Requirements

- Node.js 20 or newer
- npm

## Start the application

Install dependencies in the project root and backend, then start each service in its own terminal:

```sh
npm install
npm --prefix backend install
npm run dev:backend
```

In a second terminal, start the frontend:

```sh
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` and `/health` to the API at `http://localhost:5000`.

The backend can also be started directly with `npm --prefix backend start`. Set `PORT` to change its port. To enable optional Gemini incident analysis, provide `GEMINI_API_KEY`; deterministic triage and RCA generation work without it.

## Authentication

- Register an employee at `/signup`; registration always assigns the `employee` role.
- Sign in at `/login`. Sessions use an HttpOnly, SameSite=Lax cookie; production also marks it Secure.
- Employee passwords are stored as salted scrypt hashes in `backend/data/state.json`, never as plaintext. This existing state file is ignored by Git.
- Create an engineer account from an interactive terminal with `npm --prefix backend run create:engineer`. Public registration cannot create engineers.
- The existing role picker remains available as a local demo. In development, demo API access is enabled unless `DEMO_MODE=false`. Production always disables the demo API bypass; set `NODE_ENV=production` and configure `CLIENT_ORIGIN` for the deployed frontend.
- The JSON store is intended for this single-process local/demo application. It is not a transactional production user database; use a dedicated database before deploying for multi-process or production use.

## Production build

```sh
npm run build
```

## Main API routes

- `GET /health`
- `GET /api/tickets`, `POST /api/incidents`
- `POST /api/tickets/:id/approve`, `/reject`, `/execute`, `/resolve-learn`, `/rca`
- `GET /api/runbooks`, `POST /api/runbooks`, `PUT /api/runbooks/:id`
- `GET /api/telemetry`

Backend state is stored in `backend/data/state.json`. Remediation commands run only against the included sandbox fixtures; no host services are modified.
