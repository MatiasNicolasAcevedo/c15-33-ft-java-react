# T-041 · Mejorar la búsqueda y los resultados
- Estado: En revisión · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `fix/T-041-search-results` (desde `main` actualizado) · Depende de: T-035, T-036 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Al filtrar, nada indica qué se está viendo ni cómo volver. Si la API falla, la búsqueda, los filtros y las categorías dicen «No hay ningún alojamiento publicado», que es falso. Una categoría desconocida en la URL (`/filtered-properties/otra`) carga para siempre. En celular la barra de ambientes muestra dos de nueve y no sugiere que se desplaza. Las tres pantallas repiten el mismo código.

## Objetivo
Los resultados dicen qué se buscó, cuántos hay y cómo limpiar, y distinguen «sin resultados» de «error».

## Alcance
- Incluye: una sola pantalla de resultados compartida por las tres rutas (que no cambian), con `useLoad`, `LoadingState` y `LoadError`.
- Título con la búsqueda y la cantidad («Playa · 2 alojamientos») y «Quitar filtros»; mensaje propio cuando no hay resultados.
- Ambiente activo marcado (`aria-current`); barra de ambientes a todo el ancho, con desplazamiento evidente en celular.
- Buscador: nombres de países en español, solo los que tienen propiedades, y conserva la búsqueda al reabrirlo.
- Quitar los `console.log` del front.
- **No incluye:** buscar por fechas, paginar, mover los filtros al back ni las dos mejoras de T-034 que siguen en el Backlog.

## Leer antes
- `frontend/airbnb_clone/src/components/filteredProperties/`, `frontend/airbnb_clone/src/components/navbar/NavBarFilters.jsx`, `frontend/airbnb_clone/src/components/search/Search.jsx`
- `frontend/airbnb_clone/src/hooks/useLoad.js`

## Archivos previstos
- modificar: los anteriores y `getAllProperties` en `apiRequests.jsx`, para que lance `ApiError`; la home usa lo mismo

## Tests
- Primero los que fallan: la API da 500 en cada ruta y se ve el error con «Reintentar»; una categoría desconocida muestra «sin resultados».
- Cantidad y título por ruta, `aria-current`, axe.
- Los tests actuales de filtros siguen pasando sin cambios de comportamiento.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [ ] `grep -rn 'console.log' frontend/airbnb_clone/src --include=*.jsx | grep -v test` no devuelve nada
- [ ] Un país guardado en inglés en la base («Brazil») se encuentra por su nombre en español
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
