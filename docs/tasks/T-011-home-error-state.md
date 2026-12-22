# T-011 · Mostrar estados de carga, error y vacío en la home en vez de romperse
- Estado: En revisión · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Fase: P0 Estabilizar
- Rama: `claude/project-thread-ay3ech` (asignada por la nube, en lugar de `fix/T-011-home-error-state`) · Depende de: T-012 · Spec/ADR: —
- Revisa: 🧠 sesión nueva + 👤

## Por qué
F-2: si la API falla, `getAllProperties` (`apiRequests.jsx:228-246`) devuelve `undefined`, `CardContainer.jsx:18` lo guarda y `CardContainer.jsx:76` hace `properties.map` → excepción → la home muestra la pantalla 404 (verificado con Playwright en la auditoría).

## Objetivo
La home muestra "Cargando…", un mensaje de error con botón "Reintentar", o el `EmptyState` existente si la lista viene vacía; nunca la pantalla 404.

## Alcance
- Incluye: `CardContainer.jsx` (estados `loading`/`error`), reutilizar `components/shared/EmptyState`.
- **No incluye:** cambiar `apiRequests.jsx` (salvo que el test lo exija y esté anotado), otras pantallas (crear líneas de Backlog), estilos nuevos.

## Leer antes
- `frontend/airbnb_clone/AGENTS.md` · `docs/TESTING.md` §3–§4
- `src/components/shared/CardContainer/CardContainer.jsx` (completo) · `src/components/shared/EmptyState/EmptyState.jsx`
- `src/services/apiRequests.test.js` y `src/test/msw/{handlers,server}.js` (MSW, creados en T-009); `src/components/shared/HostCardItem/HostCardItem.test.jsx` (RTL)

## Archivos previstos
- modificar: `src/components/shared/CardContainer/CardContainer.jsx` · crear: `src/components/shared/CardContainer/CardContainer.test.jsx`

## Tests
- Primero el test que falla: MSW devuelve 500 en `GET /v1/api/property` → se ve el texto de error (por rol/texto) y no se lanza excepción.
- Lista vacía → `EmptyState`; lista con 1 propiedad → su título; "Reintentar" vuelve a llamar a la API.

## Criterios de aceptación
- [x] Primer commit con el test fallando (anotar salida en "Notas"). Evidencia: 5 de los 6 tests nuevos fallan; el del estado vacío ya pasaba
- [x] `./scripts/verify.sh --client` pasa y la cobertura no baja. Evidencia: 2026-12-22, `verify.sh` completo en verde con 158 tests del back y 20 del front; el front sube de 33,89 % a 34,85 %
- [x] Con el front corriendo (`npm run dev`) y el back apagado, la home muestra el mensaje de error y no la pantalla 404. Evidencia: probado en Chromium a 375 y 1280 px, sin excepciones; «Reintentar» muestra «Cargando…» y después el catálogo (respuesta simulada)

## Notas de implementación
- Actualización 2026-12-22: la ejecuta un agente en la nube; las menciones a Junie Lite de abajo son históricas. Con la API caída sigue apareciendo la pantalla 404 (probado).
- Dependencias revisadas el 2026-10-13: T-009 mergeada en #13 (`dc27563`), runner y mocks disponibles. Se agrega T-012 como dependencia porque la respuesta real tiene imageUrls y CardContainer/HostCardItem esperan images: el caso de lista no vacía rompe antes de poder comprobar el título. Resolver ese contrato primero en frontera; después Lite usa el fixture actualizado, sin agregar un campo ficticio images al mock ni cambiar el contrato en esta tarea.
- Orden: T-010 → T-012 → T-011 → T-013. Al mergear T-012, pasar esta tarea a la primera de Listas y preparar su prompt completo de implementación en STATUS/BACKLOG. No iniciar mientras haya un PR pendiente.
- Salida de los tests sin el arreglo (error 500 y error de red):
  ```
  TypeError: Cannot read properties of undefined (reading 'length')
  ```
- `getAllProperties` no cambia: devuelve `undefined` si falla, y la home toma como error todo lo que no sea una lista.
- El test de reintento simula `Element.prototype.animate`: jsdom no lo tiene y lo usa el efecto del `Button` de Material Tailwind.
- Apilado sobre el PR #21 (T-012), que cambia el mismo componente y crea su test: se mergea después, con la base en `main`.
- Pendiente: revisión independiente y merge.

## Resultado
- PR: [PR #22](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/22) · Qué cambió: la home muestra carga, error con «Reintentar» o vacío, y no cae en la pantalla 404 · Tests agregados: seis casos en `CardContainer.test.jsx` · Pendientes → el mismo error en la búsqueda, los filtros y las subcategorías (Backlog)
