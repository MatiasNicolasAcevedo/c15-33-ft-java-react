# T-033 · Corregir los filtros que no dan resultados sin elegir un tipo
- Estado: Hecha (PR #35 mergeado) · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-o2ll9u` (asignada por la nube, en lugar de `fix/T-033-filters-without-type`) · Depende de: T-030
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Encontrada en la [revisión de T-026](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/31#issuecomment-7980862769). Al filtrar sin elegir un tipo de propiedad nunca hay resultados: `FilteredFilters` separa el texto vacío con `split(',')` y obtiene `['']`, que no coincide con ninguna categoría. Abrir `/filtered-filters` sin parámetros muestra la página de error.

## Objetivo
Un filtro que no se elige no descarta propiedades.

## Alcance
- Incluye: filtrar sin tipo, abrir la pantalla sin parámetros y el test del filtro por servicio que pidió la revisión de T-030.
- **No incluye:** cambios en el diálogo de filtros, en la búsqueda, en las subcategorías ni en los errores de la API.

## Leer antes
- `frontend/airbnb_clone/src/components/filteredProperties/FilteredFilters.jsx`
- `frontend/airbnb_clone/src/components/filters/Filters.jsx` → `handleFilters`

## Tests
- **Primero el test que falla** (RTL + MSW, desde el diálogo): filtrar sin elegir nada y solo por servicio.
- Por tipo, por varios tipos, por varios servicios, por tipo y servicio, sin coincidencias y sin parámetros.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 300 tests del back (sin cambios en `backend/`) y 132 del front (84,73 % → 85,71 %); con #33 incorporado, 138 (86,59 %)
- [x] En el navegador (375 y 1280), con la API real: filtrar solo por «Wifi» muestra las propiedades con wifi de cualquier tipo. Evidencia: Chromium con cuatro propiedades locales; también sin elegir nada, por tipo, por tipo y servicio, y sin parámetros

## Notas de implementación
- Antes del arreglo fallaban 4 de los 8 casos de `FilteredFilters.test.jsx`: sin elegir nada, por un servicio y por varios (`Unable to find an element with the text: Casa con wifi`), y sin parámetros (`Cannot read properties of null (reading 'split')`).
- El rango de precios pasa de `parseInt` a `Number` porque, sin máximo en la URL, el límite es `Infinity`.
- Al probarlo aparecieron otras tres fallas del filtro, anteriores a esta tarea; están en el Backlog (De T-033).

## Resultado
- PR: [PR #35](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/35) · Qué cambió: los filtros funcionan sin elegir un tipo de propiedad · Pendientes → fallas del filtro anotadas en el Backlog (De T-033)
