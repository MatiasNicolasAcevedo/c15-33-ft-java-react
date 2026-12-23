# T-012 · Alinear el contrato de imágenes entre front y back
- Estado: En revisión · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera
- Fase: P0 Estabilizar
- Rama: `claude/project-thread-me17mc` (asignada por la nube, en lugar de `fix/T-012-image-contract`) · Depende de: T-018 · Spec/ADR: —
- Revisa: 🧠 modelo de frontera (sesión nueva) + 👤

## Por qué
A-9/F: el back guarda `url = "blob:http://127.0.0.1:5500/<id>"` (`ImageServiceImp.java:172-176`) y responde `imageUrls`; el front espera `property.images` (ids) y arma `${API}/img/${images[0]}` (`HostCardItem.jsx:17`, `DetailContainerCard.jsx:27`, `CardContainer.jsx:88,100`). Resultado: ninguna imagen se ve.

## Objetivo
Las cards y el detalle muestran la primera imagen de cada propiedad, servida por `GET /v1/api/img/{id}` sin token.

## Alcance
- Incluye: decidir el contrato (recomendado: `PropertyResponse` expone `imageIds` o URLs relativas `/v1/api/img/{id}`; el front arma la URL con `API_URL`), ajustar back y front, tests en ambos.
- **No incluye:** mover las imágenes fuera de la DB (Backlog P2), miniaturas, `ImageController` que devuelve la entidad (Backlog P2: DTOs).

## Leer antes
- `docs/TESTING.md` §3/§5 · `src/test/msw/handlers.js` · `src/services/apiRequests.test.js` · `src/components/shared/HostCardItem/HostCardItem.test.jsx` (referencias creadas en T-009)
- `ImageServiceImp.java:46-65,161-176` · `PropertyServiceImp.java:173-193` · `PropertyResponse.java`
- `src/components/shared/CardContainer/CardContainer.jsx:70-105` · `HostCardItem.jsx` · `DetailContainerCard.jsx`

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 158 tests del back y 14 del front en verde; el front sube de 7,06 % a 33,89 %. **Sin marcar:** el back baja una línea, de 92,54 % (620/670) a 92,39 % (619/670), porque nadie lee ya `Image.url`; quitar esa columna cambia el esquema y queda en Backlog
- [x] Test de integración: crear propiedad con imagen → `GET` del detalle → la URL/ID devuelta sirve la imagen con su `Content-Type` sin token. Evidencia: `ImageOwnershipIntegrationTest#property_whenItHasImages_returnsIdsThatServeThemWithoutToken`
- [x] Test de componente (MSW): la card renderiza `<img>` con la URL esperada. Evidencia: `CardContainer.test.jsx`, en la home, la búsqueda, los filtros y la subcategoría, y al pasar al detalle
- [x] Manual con `./scripts/dev.sh`: una propiedad creada desde la UI muestra su imagen (captura 375 y 1280 px en el PR). Evidencia: alta con el formulario (201) y foto visible sin sesión en la home y el detalle, a 375 y 1280 px, sin errores en el navegador. Las capturas están en el hilo del proyecto: la API de GitHub no permite adjuntarlas al PR

## Notas de implementación
- Actualización 2026-12-22: confirmado en el navegador que la home cae apenas existe una propiedad ([auditoría](../audits/2026-12-22-closeout.md), U-1). Va después de T-018 porque ambas tocan imágenes; el orden de la cola está en BACKLOG.
- Debe preceder a T-011: el catálogo no vacío con el contrato real imageUrls rompe actualmente en HostCardItem al leer images[0]. Alinear back/front y actualizar los fixtures/aserciones de T-009 en el mismo PR, sin debilitar asserts ni bajar umbrales. El manejo de carga/error/reintento sigue en T-011.
- Contrato elegido: `PropertyResponse.imageIds` reemplaza a `imageUrls`, y el front arma `${API_URL}/img/{id}`. No depende del host ni de datos guardados: las propiedades existentes funcionan sin migrar.
- Tests que reproducen la falla, en el primer commit. Sin el arreglo, la home y las otras tres pantallas del catálogo caen con:
  ```
  TypeError: Cannot read properties of undefined (reading '0')
  ```
- Una propiedad puede no tener fotos: la card y el detalle muestran un fondo gris y no piden `/img/undefined`.
- En el detalle la foto ahora ocupa todo su recuadro; en celular dejaba más de la mitad vacía.
- `Image.url` se sigue guardando pero nadie la lee.
- Apilado sobre el PR #20 (T-019), que cambia la misma respuesta y las mismas pantallas: se mergea después, con la base en `main`.
- Pendiente: revisión independiente y merge.

## Resultado
- PR: [PR #21](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/21) · Qué cambió: la home funciona con propiedades publicadas y las fotos se ven en las cards y el detalle · Pendientes → carga y error de la home (T-011), detalle por enlace y «Propiedades» (T-021), columna `Image.url` y orden de las fotos (Backlog)
