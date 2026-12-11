#!/usr/bin/env bash
# Prepara un contenedor Linux (sesiones cloud de Claude Code, Codespaces) para trabajar
# en Colgado: dependencias, Postgres local con la base `colgado`, migraciones y seed.
# Idempotente.
set -euo pipefail
log() { printf '\033[36m[cloud-setup]\033[0m %s\n' "$*"; }
cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)"

DB_URL="postgresql://postgres:postgres@localhost:5432/colgado"

[ -d node_modules ] && [ node_modules/.package-lock.json -nt package-lock.json ] || { log "npm ci"; npm ci --no-audit --no-fund >/dev/null; }

if command -v pg_isready >/dev/null && command -v service >/dev/null; then
  pg_isready -q -h localhost || { log "levantando postgres"; service postgresql start >/dev/null; sleep 2; }
  if [ "$(id -u)" = "0" ]; then
    su postgres -c "psql -qc \"ALTER USER postgres PASSWORD 'postgres'\"" >/dev/null
    su postgres -c "psql -lqt" | cut -d'|' -f1 | grep -qw colgado || su postgres -c "createdb colgado"
  fi
fi

if [ ! -f .env ]; then
  log "creando .env local"
  cat > .env <<ENV
DATABASE_URL="$DB_URL"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ADMIN_PASSWORD="colgado-local"
MP_SIMULADO="si"
ADMIN_SESSION_SECRET="$(head -c 48 /dev/urandom | base64 | tr -d '\n')"
ENV
fi

log "migraciones + seed"
npx prisma migrate deploy >/dev/null
npm run db:seed
