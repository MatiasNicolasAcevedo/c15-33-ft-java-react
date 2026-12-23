# T-036 · Completar el detalle de la propiedad
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-036-property-detail` (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Es la pantalla que más mira quien prueba la app y parece a medio hacer: muestra «GUEST_HOUSE MOUNTAIN», dice «1 baños», no muestra la ciudad ni los servicios, aunque la API los devuelve, y de todas las fotos solo enseña la primera. Además, al abrirla desde una lista desplazada conserva el desplazamiento.

## Objetivo
El detalle muestra en español todo lo que la API ya devuelve, con una galería de fotos.

## Alcance
- Incluye: categoría y ambiente en español, con un único mapa de textos que también usen los formularios, los filtros y `FilteredSubcategory` (hoy hay tres copias).
- «Ciudad, País»; servicios con ícono; singular y plural correctos.
- Galería: portada y miniaturas en escritorio, una foto por vez en celular, con teclado; con una sola foto se ve como hoy.
- «No disponible» solo cuando la propiedad está inactiva; las activas no necesitan aviso.
- Al entrar, la página empieza arriba; al volver atrás se recupera la posición (`ScrollRestoration` de React Router).
- **No incluye:** reservas (T-039), mapa, reseñas ni cambios en la API.

## Leer antes
- `frontend/airbnb_clone/src/components/cards/DetailContainerCard/`, `DetailCardHead/`, `DetailCardInfo/`, `DetailCardCategory/`
- `frontend/airbnb_clone/src/components/property/propertyOptions.js`

## Archivos previstos
- modificar: los anteriores y `routes`/`Root` por el desplazamiento · crear: `components/cards/DetailGallery/`, `components/cards/DetailServices/`

## Tests
- RTL: cada valor de los enums de la API tiene su texto en español; ciudad y servicios; una, varias y ninguna foto; «1 baño» y «2 baños»; galería con teclado; axe.
- Punta a punta: el desplazamiento vuelve arriba al abrir un detalle.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [ ] Ningún texto del detalle queda en mayúsculas de enum (`GUEST_HOUSE`, `WIFI`)
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
