# T-034 · Corregir servicios, «6+» y precio máximo del filtro
- Estado: Hecha (PR #36 mergeado) · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-o2ll9u-t034` (en lugar de `fix/T-034-filter-services-counts-price`) · Depende de: T-033
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Encontradas al probar T-033:
- Al volver a filtrar desde los resultados se siguen aplicando los primeros servicios: `FilteredFilters` los guarda en un `useState`.
- «6+» en dormitorios, camas o baños nunca da resultados: compara el número con el texto `6+`.
- La barra de precios llega a 1000 y ese tope se aplica siempre: las propiedades más caras no aparecen nunca, aunque no se toque el precio. La API acepta hasta 1.000.000.
- Un `services` mal formado en la URL (`/filtered-filters?services=x`) rompe la pantalla. Lo encontró la revisión de T-033.

## Objetivo
Los resultados respetan lo último que se eligió en el diálogo, sin ocultar propiedades que cumplen.

## Alcance
- Incluye: las cuatro fallas y sus tests.
- **No incluye:** rediseñar el diálogo ni cambiar el rango de la barra de precios.

## Leer antes
- `frontend/airbnb_clone/src/components/filteredProperties/FilteredFilters.jsx`
- `frontend/airbnb_clone/src/components/filters/Filters.jsx`

## Tests
- **Primero los tests que fallan** (RTL + MSW, desde el diálogo): cambiar los servicios al volver a filtrar, «6+» en los tres grupos y una propiedad de más de 1000 sin tocar el precio y un `services` inválido.
- Un precio máximo menor se respeta; al volver la barra al tope, deja de limitar.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 147 tests del front (77,78 % → 78,76 %, con la medición de Vitest 5) y 300 del back, corridos en T-033 sobre el mismo `backend/`
- [x] En el navegador (375 y 1280), con la API real: servicios, «6+» y precio corregidos (`services` inválido se comprueba en los tests). Evidencia: Chromium con cuatro propiedades locales; de «Wifi» a «Cocina» cambia la lista, «6+» muestra la de 6 dormitorios y la de 1500 aparece sin tocar el precio y no con un máximo de 999

## Notas de implementación
- Antes del arreglo fallaban 8 de los 9 casos nuevos de `FilteredFilters.test.jsx`: siete con `Unable to find an element with the text` y `services=x` con `SyntaxError: Unexpected token 'x'`. El otro, un máximo menor que 1000, ya andaba y evita que el arreglo quite el límite.
- En el tope de la barra no se manda `maxValue`, y la etiqueta dice «Valor Máximo (1000 o más)». Escribir un máximo mayor en el campo de texto limita a ese valor.
- «1» a «5» siguen pidiendo la cantidad exacta.

## Resultado
- PR: [PR #36](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/36) · Qué cambió: el filtro aplica los últimos servicios elegidos, «6+» funciona y sin precio máximo no se oculta ninguna propiedad · Pendientes → ninguno
