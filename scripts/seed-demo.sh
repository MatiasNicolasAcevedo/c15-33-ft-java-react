#!/usr/bin/env bash
# Crea por la API el dueño demo (OWNER), sus 12 propiedades de muestra y un huésped demo (USER) con un viaje reservado.
# Idempotente: solo agrega lo que falta.
# Uso: ./scripts/seed-demo.sh [URL_DEL_BACK]   (por defecto http://localhost:8080)
# Credenciales SOLO para local. Las imágenes de scripts/demo-images son ilustraciones propias.
set -uo pipefail
BASE="${1:-http://localhost:8080}/v1/api"
USERNAME="demo-owner@clonair.local"
GUEST="demo-guest@clonair.local"
PASSWORD="Demo1234!"
# Ruta relativa: Git Bash no convierte las rutas absolutas dentro de «images=@…».
cd "$(dirname "$0")/demo-images" || exit 1

register() { # usuario nombre apellido rol
  local code
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/auth/register" -H 'Content-Type: application/json' \
    -d '{"username":"'"$1"'","password":"'"$PASSWORD"'","firstname":"'"$2"'","lastname":"'"$3"'","country":"AR","role":"'"$4"'"}')
  case "$code" in
    201) echo "usuario $1 creado" ;;
    409) echo "usuario $1 ya existía (register → $code)" ;;
    *) echo "❌ el registro de $1 falló (HTTP $code)"; exit 1 ;;
  esac
}

login() { # usuario → token
  curl -fs -X POST "$BASE/auth/login" -H 'Content-Type: application/json' \
    -d '{"username":"'"$1"'","password":"'"$PASSWORD"'"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p'
}

register "$USERNAME" Demo Owner OWNER
register "$GUEST" Huésped Demo USER

TOKEN=$(login "$USERNAME")
[ -n "$TOKEN" ] || { echo "❌ login de $USERNAME falló"; exit 1; }
GUEST_TOKEN=$(login "$GUEST")
[ -n "$GUEST_TOKEN" ] || { echo "❌ login de $GUEST falló"; exit 1; }

# Las propiedades del usuario demo, incluidas las inactivas: así una segunda corrida no duplica.
OWNER_ID=$(curl -fs -H "Authorization: Bearer $TOKEN" "$BASE/user/username/$USERNAME" | sed -n 's/^{"id":"\([^"]*\)".*/\1/p')
[ -n "$OWNER_ID" ] || { echo "❌ no se pudo leer el usuario demo"; exit 1; }
EXISTING=$(curl -fs -H "Authorization: Bearer $TOKEN" "$BASE/property/user/$OWNER_ID") \
  || { echo "❌ no se pudieron leer las propiedades demo"; exit 1; }

CREATED=0 TOTAL=0
# El título identifica a cada propiedad. Las fotos van separadas por espacios; la primera es la portada.
property() { # fotos título descripción precio país ciudad categoría subcategoría baños camas dormitorios servicios
  TOTAL=$((TOTAL + 1))
  case "$EXISTING" in *"\"title\":\"$2\""*) return ;; esac
  local code photo photos=()
  for photo in $1; do photos+=(-F "images=@$photo;type=image/jpeg"); done
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/property" -H "Authorization: Bearer $TOKEN" \
    "${photos[@]}" --form-string "title=$2" --form-string "description=$3" \
    --form-string "value=$4" --form-string "country=$5" --form-string "city=$6" \
    --form-string "category=$7" --form-string "subCategory=$8" --form-string "bathroom=$9" \
    --form-string "bed=${10}" --form-string "bedroom=${11}" --form-string "services=${12}" --form-string "active=true")
  [ "$code" = 201 ] || { echo "❌ no se pudo crear «$2» (HTTP $code)"; exit 1; }
  CREATED=$((CREATED + 1))
}

property "casa-mar.jpg casa-mar-2.jpg casa-mar-3.jpg" "Casa frente al mar" \
  "Casa luminosa sobre la arena, con galería y bajada directa a la playa. Ideal para una familia." \
  180 Uruguay "Punta del Diablo" house beach 2 4 2 "wifi,kitchen,parking_lot,grill,pets_allowed"
property refugio-montana.jpg "Refugio en los Andes" \
  "Cabaña de troncos con chimenea y vista a los cerros nevados, a minutos del centro de esquí." \
  140 Argentina Bariloche guest_house mountain 1 3 2 "wifi,kitchen,heating,breakfast"
property casa-lago.jpg "Casa del lago" \
  "Casa moderna con muelle propio y bote a remo. Mucho silencio y los mejores atardeceres." \
  210 Chile "Puerto Varas" house lake 2 5 3 "wifi,kitchen,washing_machine,heating,parking_lot"
property depto-centro.jpg "Departamento con vista a la ciudad" \
  "Departamento de un ambiente con ventanal, cerca del subte, bares y museos." \
  95 Argentina "Buenos Aires" apartment urban 1 2 1 "wifi,kitchen,air_conditioner,early_cancellation"
property "casa-campo.jpg casa-campo-2.jpg casa-campo-3.jpg" "Casa de campo entre viñedos" \
  "Casa de adobe con hogar a leña y galería entre las viñas. Bodegas a pocos minutos en bicicleta." \
  165 Argentina Mendoza house countryside 2 6 3 "wifi,kitchen,heating,parking_lot,grill,cradle"
property "hotel-pileta.jpg hotel-pileta-2.jpg hotel-pileta-3.jpg" "Hotel con pileta y jardín" \
  "Habitación amplia con vista a la pileta, reposeras y desayuno casero servido en el jardín." \
  130 Uruguay Salto hotel swimming_pool 1 2 1 "wifi,swimming_pool,breakfast,air_conditioner,parking_lot"
property "posada-selva.jpg posada-selva-2.jpg posada-selva-3.jpg" "Posada en la selva" \
  "Habitación sobre pilotes con techo de paja, hamaca y desayuno con frutas. Se duerme con los sonidos de la selva." \
  120 Colombia Leticia hotel tropical 1 3 1 "wifi,breakfast,air_conditioner,early_cancellation"
property "cabana-bosque.jpg cabana-bosque-2.jpg cabana-bosque-3.jpg" "Cabaña alpina en el bosque" \
  "Cabaña de techo a dos aguas rodeada de pinos, con dormitorio en el altillo y fogón para la noche." \
  110 Argentina "Villa La Angostura" guest_house cabin 1 4 2 "wifi,kitchen,heating,grill,pets_allowed"
property domo-estrellas.jpg "Domo bajo las estrellas" \
  "Domo equipado en pleno desierto, con cama de verdad y uno de los cielos más limpios del mundo." \
  85 Chile "San Pedro de Atacama" guest_house camping 1 2 1 "breakfast,parking_lot,smoking_allowed"
property loft-terraza.jpg "Loft con terraza" \
  "Loft con terraza propia para ver la ciudad encenderse al atardecer. A pasos de la rambla." \
  105 Uruguay Montevideo apartment urban 1 2 1 "wifi,kitchen,washing_machine,air_conditioner,pets_allowed"
property hotel-playa.jpg "Hotel sobre la playa" \
  "Habitación con balcón al mar, sombrilla y reposeras incluidas. La arena empieza en la puerta." \
  190 Ecuador Montañita hotel beach 1 3 1 "wifi,breakfast,air_conditioner,cradle,early_cancellation"
property depto-lago.jpg "Departamento con balcón al lago" \
  "Departamento luminoso con balcón sobre el agua, ideal para desayunar mirando los veleros." \
  90 Argentina "Villa Carlos Paz" apartment lake 1 3 1 "wifi,kitchen,heating,parking_lot"

echo "propiedades demo: $CREATED creadas, $((TOTAL - CREATED)) ya existían"

# Un viaje próximo para el huésped. Si ya tiene uno que se puede cancelar, no agrega otro.
days_ahead() { date -d "+$1 days" +%F 2>/dev/null || date -v "+$1d" +%F; } # GNU o macOS
TRIPS=$(curl -fs -H "Authorization: Bearer $GUEST_TOKEN" "$BASE/reservation/mine") \
  || { echo "❌ no se pudieron leer los viajes de $GUEST"; exit 1; }
case "$TRIPS" in
  *'"cancellable":true'*) echo "el huésped demo ya tenía un viaje próximo" ;;
  *)
    LAKE_ID=$(curl -fs "$BASE/property" | grep -o '"id":"[^"]*","title":"Casa del lago"' | head -n 1 | cut -d '"' -f 4)
    [ -n "$LAKE_ID" ] || { echo "❌ no se encontró «Casa del lago» para reservarla"; exit 1; }
    code=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/reservation" -H "Authorization: Bearer $GUEST_TOKEN" \
      -H 'Content-Type: application/json' \
      -d '{"propertyId":"'"$LAKE_ID"'","checkIn":"'"$(days_ahead 30)"'","checkOut":"'"$(days_ahead 34)"'","guests":2}')
    case "$code" in
      201) echo "viaje demo reservado en «Casa del lago»" ;;
      409) echo "⚠️ otra persona ya reservó «Casa del lago» en esas fechas: el huésped demo queda sin viaje" ;;
      *) echo "❌ no se pudo reservar el viaje demo (HTTP $code)"; exit 1 ;;
    esac ;;
esac
echo "✅ login demo OK · dueño: $USERNAME · huésped: $GUEST · contraseña: $PASSWORD"
