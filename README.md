# SpecForge Starter

SpecForge is an AI-first Spec-Driven Development control plane.

It is not a browser IDE and not another AI chat wrapper. The goal is to manage the full delivery flow:

1. Research
2. Specification
3. Build & Test
4. Release Prep

The repository is intentionally structured as a monorepo so the product can evolve as a set of independent but coordinated applications and packages.

## Scope for v1

In scope:

- Web applications
- Backend/API services
- CLI/workers
- Android build/test lane
- GitHub first
- GitLab later
- Docker sandbox first
- Daytona/remote sandbox later

Out of scope for v1:

- iOS application runtime
- macOS application runtime
- Full browser IDE replacement
- Public multi-tenant cloud hardening

## Repository layout

```text
apps/
  web/                  # Next.js frontend
  api/                  # Go API service
  worker/               # async worker
packages/
  ui/                   # shared UI components
  sdd-core/             # stage model and artifact rules
  git-providers/        # GitHub/GitLab abstractions
  sandbox-providers/    # Docker/Daytona abstractions
presets/
  specforge/            # Spec Kit compatible preset/templates
infra/
  docker-compose/       # local infrastructure
docs/
  product/              # product specs and UX
  architecture/         # architecture docs and ADRs
  development/          # engineering conventions
  operations/           # runbooks and deployment docs
  security/             # security model and threat notes
specs/
  000-platform-core/    # first platform specification
.specforge/
  project.yaml          # SpecForge project metadata
  sandbox.yaml          # sandbox contract
  stages.yaml           # stage model
```

## Local start

```bash
cp .env.example .env
docker compose -f infra/docker-compose/docker-compose.yml up -d
```

Then run apps separately:

```bash
cd apps/api
go run ./cmd/specforge-api
```

```bash
cd apps/web
npm install
npm run dev
```

## Development principles

- Git is the source of truth for specification artifacts.
- Database stores state, indexes, runtime status and audit trail.
- Every feature starts from Research and Specification before Build.
- Earlier-stage changes may mark later artifacts as stale.
- Sandbox must be reproducible from repository configuration.
- AI agents must work inside visible, reviewable, auditable sessions.
