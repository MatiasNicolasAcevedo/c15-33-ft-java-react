#!/usr/bin/env bash
# Crea el usuario ADMIN de prueba. La API no permite registrar administradores: se registra
# como USER y se cambia su rol en la base de docker compose. Idempotente.
# Uso: ./scripts/create-admin.sh     (con la DB de compose y el back en http://localhost:8080)
# SOLO para local: solo habla con localhost y con el contenedor de la base de este repo.
set -uo pipefail
. "$(dirname "$0")/lib.sh"

API="http://localhost:8080/v1/api/auth"
ADMIN_USER="demo-admin@clonair.local"
ADMIN_PASS="Demo1234!"
USER_JSON='{"username":"'$ADMIN_USER'","password":"'$ADMIN_PASS'","firstname":"Demo","lastname":"Admin","country":"AR","role":"USER"}'
LOGIN_JSON='{"username":"'$ADMIN_USER'","password":"'$ADMIN_PASS'"}'

login() { curl -s -w '\n%{http_code}' -X POST "$API/login" -H 'Content-Type: application/json' -d "$LOGIN_JSON"; }

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$API/register" -H 'Content-Type: application/json' -d "$USER_JSON")
case "$code" in
  201) echo "usuario creado" ;;
  409) echo "el usuario ya existía" ;;
  000) echo "❌ el back no responde en http://localhost:8080: levantalo antes (./scripts/dev.sh)"; exit 1 ;;
  *) echo "❌ el registro falló (HTTP $code)"; exit 1 ;;
esac

# Antes de darle permisos, comprueba que la cuenta sea la de este script.
[ "$(login | tail -1)" = 200 ] || { echo "❌ $ADMIN_USER existe con otra contraseña: no se le da el rol ADMIN"; exit 1; }

# Las credenciales son las que ya tiene el contenedor.
docker compose -f "$ROOT/docker-compose.yml" exec -T db \
  sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" exec mysql -u"$MYSQL_USER" "$MYSQL_DATABASE"' \
  <<<"UPDATE user SET role = 'ADMIN' WHERE username = '$ADMIN_USER';" \
  || { echo "❌ no se pudo cambiar el rol en la base: ¿está levantada? (docker compose up -d --wait db)"; exit 1; }

if login | grep -q '"role":\["ADMIN"\]'; then
  echo "✅ ADMIN listo · usuario: $ADMIN_USER · contraseña: $ADMIN_PASS"
else
  echo "❌ el usuario no quedó como ADMIN: ¿el back usa otra base que la de docker compose?"; exit 1
fi
