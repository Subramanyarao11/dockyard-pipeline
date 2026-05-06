## Dockyard (Build Pipeline)

One-page deployment pipeline UI: submit a Git URL or upload a zip, watch **Railpack** build a container image, run it with **Docker**, and expose it via **Caddy**. Build logs stream live to the UI over **SSE** and persist in **SQLite** (Prisma).

<p align="center">
  <img alt="Dockyard UI screenshot" src="./Screenshot%202026-05-06%20at%206.30.34%E2%80%AFPM.png" width="900" />
</p>

---

## What you get

- **Single-page UI**: create deployments + view status + live logs
- **Build pipeline**: `git clone` / zip extract → Railpack build → Docker run
- **Ingress**: Caddy reverse-proxies every deployed container under `/deploy/<id>`
- **Logs**: streamed live (SSE) and persisted (SQLite)
- **Runtime env vars**: optional `KEY=VALUE` lines passed into the deployed container (e.g. `JWT_SECRET`)

---

## Architecture (high level)

- **Client**: `apps/client` (Vite + React + TanStack Router/Query + Tailwind/Shadcn-style components)
- **API**: `apps/api` (NestJS + Prisma + Dockerode + Caddy Admin API + SSE)
- **Ingress**: Caddy (`:80`) routes:
  - `/api/*` + `/deployments/*` → API
  - everything else → API (serves the SPA)
  - deployments are dynamically routed via Caddy Admin API

---

## Requirements

- Docker Desktop (or Docker Engine) running
- `docker compose`

---

## Run (Docker)

```bash
cp .env.example .env
docker compose up --build
```

- **UI**: `http://localhost`
- **API**: `http://localhost:3001`
- **Caddy Admin**: `http://localhost:2019`

---

## Run (local dev)

```bash
npm install
cp .env.example .env
npm run dev
```

---

## Using runtime env vars (for apps like NestJS JWT)

In the UI, fill “Environment variables (optional)” with one per line:

```text
JWT_SECRET=devsecret
DATABASE_URL=postgres://...
```

These are injected into the deployed container at runtime (in addition to `NODE_ENV=production`).

---

## Useful endpoints

- `GET /deployments` list deployments
- `POST /deployments` create from git
- `POST /deployments/upload` create from zip upload
- `GET /deployments/:id/logs` stream logs (SSE)
- `DELETE /deployments/:id` delete deployment (stops container + removes route)

---

## Troubleshooting

- **Deployed URL shows the pipeline UI**: create a fresh deployment (routes are dynamic; older routes may have been created before routing fixes).
- **Build fails with BuildKit error**: ensure Docker is running; the API will start a `moby/buildkit` container automatically.
- **App crashes after deploy (e.g. JWT secret missing)**: provide required env vars in the deploy form (e.g. `JWT_SECRET=...`).

