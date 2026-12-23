# T-036 · Completar el detalle de la propiedad
- Estado: En revisión · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [x] Ningún texto del detalle queda en mayúsculas de enum (`GUEST_HOUSE`, `WIFI`)
- [x] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Rama real: `claude/project-thread-tj5nqw`, la que asigna el entorno.
- `ScrollRestoration` no alcanza para volver atrás: recupera la posición antes de que responda la API, con la página todavía corta. `useLateScrollRestoration` la repite cuando la página crece y se detiene en cuanto la persona la usa.
- La prueba de punta a punta del desplazamiento falla sin el cambio: en celular el detalle abría a 889 px. Solo con `ScrollRestoration`, volver dejaba la lista en 248 px en lugar de 2095.
- El mapa único también lo usa `NavBarFilters`, que era una cuarta copia. Cambian algunos textos: «Wi-Fi», «Se puede fumar» y «Permite mascotas» en los filtros; «Casa de huéspedes» y «Parrilla» en los formularios. Dos tests siguen el texto nuevo.
- La propiedad sembrada de punta a punta pasa a tener dos fotos: así axe mira la galería en el navegador.
- El detalle usa «dormitorios», como los formularios y los filtros; antes decía «habitaciones».

## Resultado  _(al cerrar)_
- `verify.sh` en verde: 301 tests del back y 195 del front. Cobertura del front: 91,09 % de líneas (antes 90,35 %).
- Punta a punta contra `dev.sh`: las 22 pruebas pasan en 1280 y 375 px. La última corrida completa dio 21 y falló la del desplazamiento en celular, porque el alto fijo de la prueba dejaba la tarjeta tapada; se corrigió la prueba y pasó repetida tres veces. `e2e.sh` se comprueba en GitHub.
- Capturas a 375 y 1280 px en el hilo del PR (`etapa2/T-036/` de los archivos del proyecto).
- Queda para otras tareas: el orden de las fotos lo decide la base (T-037) y las propiedades publicadas desde el alta muestran «ciudad» como ciudad (T-042).
