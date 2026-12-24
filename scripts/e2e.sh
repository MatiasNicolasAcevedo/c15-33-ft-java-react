#!/usr/bin/env bash
# Pruebas de punta a punta: levanta DB + back + front en contenedores, crea el usuario demo y corre Playwright.
# Usa un proyecto de compose propio (clonair-e2e): no toca los datos de desarrollo y los borra al terminar.
# Uso: ./scripts/e2e.sh [--keep] [opciones de Playwright]
#      E2E_BROWSER=firefox|webkit ./scripts/e2e.sh   otro navegador (por defecto, chromium)
#      --keep   deja la app levantada para repetir tests con `npx playwright test` desde e2e/
# Reporte en e2e/playwright-report/; logs en .verify-logs/e2e-*.log.
set -uo pipefail
. "$(dirname "$0")/lib.sh"

KEEP=0 UP=0
case "${1:-}" in
  --keep) KEEP=1; shift ;;
  -h|--help) sed -n 2,7p "$0"; exit 0 ;;
esac

E2E_DIR="$ROOT/e2e"
BROWSER="${E2E_BROWSER:-chromium}"
LOGS="$ROOT/.verify-logs"; mkdir -p "$LOGS"
# Puerto propio para no chocar con la DB que dev.sh deja corriendo.
export DB_PORT="${E2E_DB_PORT:-3307}"
compose() { docker compose -p clonair-e2e -f "$ROOT/docker-compose.yml" --profile app "$@"; }

finish() {
  local rc=$?
  trap - EXIT
  compose logs --no-color >"$LOGS/e2e-app.log" 2>&1
  if [ $KEEP = 1 ] && [ $UP = 1 ]; then
    echo "■ la app sigue en http://localhost:8081. Para apagarla: docker compose -p clonair-e2e --profile app down -v"
  else
    compose down -v >"$LOGS/e2e-down.log" 2>&1 || echo "⚠️ no se pudo apagar la app: ver .verify-logs/e2e-down.log"
  fi
  exit $rc
}

command -v docker >/dev/null || { echo "❌ falta Docker (ver README → Prerrequisitos)"; exit 1; }

echo "▶ e2e: npm ci (log: .verify-logs/e2e-install.log)"
cd "$E2E_DIR" || exit 1
npm ci --no-audit --no-fund >"$LOGS/e2e-install.log" 2>&1 || { echo "❌ npm ci"; tail -5 "$LOGS/e2e-install.log"; exit 1; }
# Con PLAYWRIGHT_BROWSERS_PATH definido, el entorno ya trae el navegador.
if [ -z "${PLAYWRIGHT_BROWSERS_PATH:-}" ]; then
  npx playwright install ${CI:+--with-deps} "$BROWSER" >>"$LOGS/e2e-install.log" 2>&1 \
    || { echo "❌ no se pudo instalar $BROWSER"; tail -5 "$LOGS/e2e-install.log"; exit 1; }
fi

trap finish EXIT
trap 'exit 130' INT TERM

echo "▶ app: docker compose --profile app up --build (log: .verify-logs/e2e-up.log)"
compose up -d --build --wait >"$LOGS/e2e-up.log" 2>&1 || { echo "❌ la app no levantó"; tail -15 "$LOGS/e2e-up.log"; exit 1; }
UP=1
"$ROOT/scripts/seed-demo.sh" || exit 1

echo "▶ playwright (reporte: e2e/playwright-report/)"
npx playwright test "$@"
