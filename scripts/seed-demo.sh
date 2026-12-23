#!/usr/bin/env bash
# Crea por la API el usuario demo (OWNER) y sus 4 propiedades de muestra. Idempotente: solo agrega lo que falta.
# Uso: ./scripts/seed-demo.sh [URL_DEL_BACK]   (por defecto http://localhost:8080)
# Credenciales SOLO para local. Las imágenes de scripts/demo-images son ilustraciones propias.
set -uo pipefail
BASE="${1:-http://localhost:8080}/v1/api"
USERNAME="demo-owner@clonair.local"
USER_JSON='{"username":"'$USERNAME'","password":"Demo1234!","firstname":"Demo","lastname":"Owner","country":"AR","role":"OWNER"}'
LOGIN_JSON='{"username":"'$USERNAME'","password":"Demo1234!"}'
# Ruta relativa: Git Bash no convierte las rutas absolutas dentro de «images=@…».
cd "$(dirname "$0")/demo-images" || exit 1

code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/register" -H 'Content-Type: application/json' -d "$USER_JSON")
case "$code" in
  201) echo "usuario demo creado" ;;
  409) echo "usuario demo ya existía (register → $code)" ;;
  *) echo "❌ registro demo falló (HTTP $code)"; exit 1 ;;
esac

TOKEN=$(curl -fs -X POST "$BASE/auth/login" -H 'Content-Type: application/json' -d "$LOGIN_JSON" | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
[ -n "$TOKEN" ] || { echo "❌ login demo falló"; exit 1; }

# Las propiedades del usuario demo, incluidas las inactivas: así una segunda corrida no duplica.
OWNER_ID=$(curl -fs -H "Authorization: Bearer $TOKEN" "$BASE/user/username/$USERNAME" | sed -n 's/^{"id":"\([^"]*\)".*/\1/p')
[ -n "$OWNER_ID" ] || { echo "❌ no se pudo leer el usuario demo"; exit 1; }
EXISTING=$(curl -fs -H "Authorization: Bearer $TOKEN" "$BASE/property/user/$OWNER_ID") \
  || { echo "❌ no se pudieron leer las propiedades demo"; exit 1; }

CREATED=0
# El título identifica a cada propiedad.
property() { # imagen título descripción precio país ciudad categoría subcategoría baños camas dormitorios servicios
  case "$EXISTING" in *"\"title\":\"$2\""*) return ;; esac
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/property" -H "Authorization: Bearer $TOKEN" \
    -F "images=@$1;type=image/jpeg" --form-string "title=$2" --form-string "description=$3" \
    --form-string "value=$4" --form-string "country=$5" --form-string "city=$6" \
    --form-string "category=$7" --form-string "subCategory=$8" --form-string "bathroom=$9" \
    --form-string "bed=${10}" --form-string "bedroom=${11}" --form-string "services=${12}" --form-string "active=true")
  [ "$code" = 201 ] || { echo "❌ no se pudo crear «$2» (HTTP $code)"; exit 1; }
  CREATED=$((CREATED + 1))
}

property casa-mar.jpg "Casa frente al mar" \
  "Casa luminosa sobre la arena, con galería y bajada directa a la playa. Ideal para una familia." \
  180 Uruguay "Punta del Diablo" house beach 2 4 2 "wifi,kitchen,parking_lot,grill,pets_allowed"
property refugio-montana.jpg "Refugio en los Andes" \
  "Cabaña de troncos con chimenea y vista a los cerros nevados, a minutos del centro de esquí." \
  140 Argentina "San Carlos de Bariloche" guest_house mountain 1 3 2 "wifi,kitchen,heating,breakfast"
property casa-lago.jpg "Casa del lago" \
  "Casa moderna con muelle propio y bote a remo. Mucho silencio y los mejores atardeceres." \
  210 Chile "Puerto Varas" house lake 2 5 3 "wifi,kitchen,washing_machine,heating,parking_lot"
property depto-centro.jpg "Departamento con vista a la ciudad" \
  "Departamento de un ambiente con ventanal, cerca del subte, bares y museos." \
  95 Argentina "Buenos Aires" apartment urban 1 2 1 "wifi,kitchen,air_conditioner,early_cancellation"

echo "propiedades demo: $CREATED creadas, $((4 - CREATED)) ya existían"
echo "✅ login demo OK · usuario: $USERNAME · contraseña: Demo1234!"
