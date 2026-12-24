# T-045 · Pulir textos, filtros y demo
- Estado: Hecha (PR #51 mergeado) · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-xocf6p`, asignada por el entorno (desde `main` actualizado) · Depende de: T-037, T-041, T-042, T-044 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Quedaban en el Backlog detalles chicos que se notan al usar la app: «1 adultos», «Desde $NaN», «Brazil» en una tarjeta, un precio que no se deja escribir y un detalle que se abre a mitad de página.

## Objetivo
Los textos, los filtros y la demo online no muestran esas fallas.

## Alcance
- Incluye, del Backlog de T-041: singulares del buscador, precios inválidos en la URL y `getImageUrlById`, que nadie usa.
- De T-042: el mismo nombre en el menú y en la pantalla de alta; «Huésped» con tilde.
- De T-037: países en español en tarjetas, detalle, viajes y listas, sin cambiar lo que se guarda.
- De T-034: precio mínimo mayor que 1000 y un `services` de la URL que no es un objeto.
- De T-044: versión en los datos guardados, la banda que mueve la página, el control de que el build normal no contiene la demo y el detalle que se abre desplazado.
- **No incluye:** errores por campo ni fotos de los formularios (T-046), el back (T-047) ni el enlace a la demo (T-043).

## Tests
- Primero los que fallan, en su propio commit.
- La posición al abrir y la banda se comprueban en un navegador: jsdom no dibuja.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia (2026-12-24): 409 tests del back y 387 del front (94,98 % de líneas; antes, 94,12 %)
- [x] Un país guardado en inglés se lee en español y el formulario sigue mandando el nombre en inglés. Evidencia: `countryNames.test.js`, `HostCardItem.test.jsx`, `DetailContainerCard.test.jsx`, `Trips.test.jsx`, `PropertyRegister.test.jsx` y `PersonalInfoForm.test.jsx`
- [x] Se puede filtrar desde un precio mayor que 1000 sin tocar el máximo. Evidencia: `FilteredFilters.test.jsx`
- [x] El detalle abierto por su dirección empieza arriba y, al recargarlo, conserva la posición. Evidencia: `detail.spec.ts`
- [x] La banda de la demo aparece junto con la página. Evidencia: `online-demo.spec.ts`
- [x] `scripts/check-demo-build.sh` pasa con el build normal y falla si se le da el de demo; corre en `demo.yml`
- [x] Probado en el navegador a 375 y 1280 px. Evidencia: pruebas de punta a punta contra `dev.sh` y capturas en los archivos del proyecto (`etapa4/T-045/`)

## Notas de implementación
- Antes del cambio fallaban 21 tests del front (`Unable to find … «Cádiz, España»`, `Value "Brasil" not found in options`), la banda de la demo y el detalle (`Expected: 0, Received: 300`), estos dos a 375 y 1280 px.
- **Detalle desplazado:** confirmado también en `main`, no solo en la demo. React Router guarda la posición con la clave de la navegación, y toda página abierta por su dirección usa `default`: heredaba la de la página anterior. Ahora esa clave es la ruta.
- **Precios del filtro:** cada cambio se rechazaba si cruzaba el otro valor, así que tampoco se podía escribir «1000» de máximo con un mínimo de 300. Ahora se escribe libremente; si quedan al revés, se dan vuelta al filtrar. Sin tope es un máximo vacío, y 1000 escrito a mano es un tope de 1000.
- **Datos de la demo:** el número va dentro de los datos (`STATE_VERSION`) y no en la clave, para no dejar fotos viejas ocupando lugar. Hay que subirlo a mano al cambiar la forma de los datos o `seed.js`.
- **Banda:** `Suspense` envuelve toda la página; en el build normal no hay nada que esperar.
- «Ciudad» coincide con la opción «Ciudad del Vaticano» de la lista de países: dos pruebas de punta a punta pasaron a buscarla exacta.

## Resultado
- PR: [PR #51](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/51) · Qué cambió: textos, países, filtros y demo sin las fallas de arriba · Pendientes → ninguno
