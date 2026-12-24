#!/usr/bin/env bash
# Comprueba que el build normal no contiene la demo online. Sale ≠ 0 si aparece.
# Uso: ./scripts/check-demo-build.sh   (después de `npm run build` y `npm run build:demo`)
set -uo pipefail
. "$(dirname "$0")/lib.sh"

NORMAL="$CLIENT_DIR/dist" DEMO="$CLIENT_DIR/dist-demo"
FAIL=0

for dir in "$NORMAL" "$DEMO"; do
  [ -f "$dir/index.html" ] || { echo "❌ falta ${dir#"$ROOT"/}: corré npm run build y npm run build:demo"; exit 1; }
done

# Un texto de cada parte: los datos guardados, las cuentas, la banda y la ruta de la API simulada.
for text in clonair-demo demo-guest "Entrar como" demo-api; do
  if ! grep -rqF -- "$text" "$DEMO"; then
    echo "❌ «$text» ya no está en la demo: así este control no ve nada. Cambialo en $0"; FAIL=1
  fi
  if grep -rlF -- "$text" "$NORMAL"; then
    echo "❌ el build normal contiene «$text», que es de la demo"; FAIL=1
  fi
done

[ $FAIL = 0 ] && echo "✅ el build normal no contiene la demo"
exit $FAIL
