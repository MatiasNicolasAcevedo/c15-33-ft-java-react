# T-037 · Armar un catálogo de demo con más propiedades
- Estado: Hecha (PR #44 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-o2ay2s`, asignada por el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Con cuatro propiedades la home queda casi vacía en escritorio y cinco de los nueve ambientes de la barra (Campo, Pileta, Tropical, Cabaña y Camping) no devuelven nada. Todas tienen una sola foto. Además, la API no guarda el orden de las fotos: la portada puede ser cualquiera.

## Objetivo
La app de demo se ve llena, cada ambiente tiene al menos un resultado y la primera foto subida es la portada.

## Alcance
- Incluye: primero, el orden: `Image` guarda la posición con la que se subió y la API devuelve `imageIds` en ese orden. La columna nueva admite nulos, para las fotos que ya existen, que quedan al final.
- `seed-demo.sh`: 12 propiedades en total, con los nueve ambientes y los cuatro tipos; al menos cuatro con tres fotos. Sigue siendo idempotente.
- Ilustraciones propias, del mismo estilo que las cuatro actuales, en `scripts/demo-images/` (1200 px de ancho, hasta 80 KB cada una).
- Un segundo usuario de demo con rol USER, `demo-guest@clonair.local`, para probar como huésped.
- La tarjeta del catálogo muestra «Ciudad, País».
- **No incluye:** fotos de terceros o generadas que parezcan lugares reales, quitar `Image.url`, sacar las imágenes de la base ni cambiar el detalle (T-036).

## Leer antes
- `scripts/seed-demo.sh`, `scripts/demo-images/`
- `backend/src/main/java/com/clonair/back/image/Image.java`, `property/PropertyServiceImp.java`
- `e2e/tests/demo.spec.ts`

## Archivos previstos
- modificar: los anteriores, `HostCardItem.jsx` y los números de propiedades en README, `docs/SETUP.md` y `docs/releases/` si corresponde a la versión nueva

## Tests
- Primero el test de integración que falla: subir tres fotos y recibir `imageIds` en el mismo orden, también después de editar con fotos nuevas.
- Punta a punta: las 12 propiedades una sola vez y cada ambiente con resultados.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, corrido por partes (`--server` y `--client`): con `main` incorporada (PR 41, 42 y 43), 381 tests del back (93,59 → 93,61 % de líneas) y 213 del front (91,34 → 91,35 %)
- [x] Correr `seed-demo.sh` dos veces: la segunda informa 0 creadas. Evidencia: con la base vacía, `12 creadas, 0 ya existían`; al repetir, `0 creadas, 12 ya existían`
- [x] Con una base creada antes del cambio, la app levanta y muestra las fotos que ya había. Evidencia: base creada con `main` (3593955), cuatro propiedades de demo y una con tres fotos; al levantar este cambio, los mismos `imageIds` en el mismo orden, y el seed sumó las 8 que faltaban
- [x] El job `e2e` pasa en GitHub. Evidencia: [PR #44](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/44), 28 de 28
- [x] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR. Evidencia: Chromium contra `dev.sh`; capturas en los archivos del proyecto (`etapa2/T-037/`) y 28 pruebas de punta a punta en verde en los dos anchos

## Notas de implementación  _(las completa quien implementa)_
- **Test primero:** sin el arreglo, `photos_areReturnedInUploadOrder_whenCreatedAndWhenReplaced` falla porque `imageIds` vuelve en otro orden. Usa seis fotos y no tres: con ids aleatorios, tres salen bien de casualidad una de cada seis veces.
- **Orden:** `Image.position`, desde 0, y `@OrderBy("position ASC NULLS LAST, id ASC")` en `Property.images`. MySQL pone los nulos primero, por eso el `NULLS LAST`. Al editar con fotos nuevas se numeran de nuevo, también las que conservan su id.
- **Reservas (T-038):** `ImageRepository.findIdsByProperties`, que elige la portada de «Mis viajes», usa el mismo orden; `getMine_showsTheFirstUploadedPhotoAsCover` falla con el orden anterior por id.
- **Fotos viejas:** quedan sin posición y se ordenan por id. Una base sembrada antes conserva una sola foto en «Casa frente al mar»: el script no edita lo que ya existe.
- **Países:** el buscador compara con los nombres en inglés de `countries-list`. Los del catálogo se escriben igual en los dos idiomas; «Brasil» no se encontraría.
- **Ilustraciones:** 18 nuevas, dibujadas como SVG para este proyecto; ninguna es foto ni representa un lugar real.
- **Tests cambiados:** los de `PropertiesContainer` y `HostCardItem` buscaban solo el país; ahora piden «Ciudad, País».

## Resultado  _(al cerrar)_
- 12 propiedades (nueve ambientes, cuatro tipos; cinco con tres fotos), `demo-guest@clonair.local` y fotos en orden de subida. Mergeada en el [PR #44](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/44).
