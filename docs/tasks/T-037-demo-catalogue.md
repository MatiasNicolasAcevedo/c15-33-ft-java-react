# T-037 · Armar un catálogo de demo con más propiedades
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-037-demo-catalogue` (desde `main` actualizado) · Depende de: — · Spec/ADR: —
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] Correr `seed-demo.sh` dos veces: la segunda informa 0 creadas
- [ ] Con una base creada antes del cambio, la app levanta y muestra las fotos que ya había
- [ ] El job `e2e` pasa en GitHub
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
