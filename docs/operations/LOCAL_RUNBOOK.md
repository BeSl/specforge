# Local Runbook

## Start dependencies

```bash
docker compose -f infra/docker-compose/docker-compose.yml up -d
```

## Stop dependencies

```bash
docker compose -f infra/docker-compose/docker-compose.yml down
```

## Run API

```bash
cd apps/api
go run ./cmd/specforge-api
```

## Run web

```bash
cd apps/web
npm install
npm run dev
```

## Run tests

```bash
scripts/test.sh
```
