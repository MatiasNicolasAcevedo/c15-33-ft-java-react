# T-019 · Dejar de exponer mails y perfiles ajenos
- Estado: En revisión · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-8wcq96` (asignada por la nube, en lugar de `fix/T-019-public-data-exposure`) · Depende de: T-010, T-031, T-031
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), H-4 y H-5. El catálogo público devuelve `username`, que es el mail del dueño, y las propiedades con `active=false`. `GET /user/{id}` y `GET /user/username/{mail}` devuelven a cualquier usuario autenticado el perfil de otro, con mail y contacto.

## Objetivo
Un anónimo ve el nombre del anfitrión, no su mail; cada usuario lee solo su propio perfil y ADMIN todos.

## Alcance
- Incluye: reemplazar `username` por un nombre visible en `PropertyResponse` y ajustar los consumidores del front; permisos en ambos GET de usuario; ocultar propiedades inactivas a quien no es su dueño, en listado, detalle y `property/user/{id}`.
- **No incluye:** mostrar un contacto al reservar, paginación, edición de perfil.

## Leer antes
- `backend/src/main/java/com/clonair/back/property/PropertyResponse.java` y `PropertyServiceImp.java` (`propertyToResponseMap`, `getAll`, `getByUser`)
- `backend/src/main/java/com/clonair/back/user/UserController.java`
- `frontend/airbnb_clone/src/components/cards/DetailCardInfo/` y `frontend/airbnb_clone/src/components/admin/AdminPanel.jsx`

## Tests
- **Primero los tests que fallan**: catálogo y detalle anónimos no contienen el mail; perfil ajeno → 403; propio → 200; ADMIN → 200.
- Propiedad inactiva: ausente del catálogo anónimo, visible para su dueño.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 157 tests del back y 7 del front en verde; back 92,54 % de líneas (620/670), antes 91,81 %; front 7,06 %, antes 1,65 %
- [x] `curl -s localhost:8080/v1/api/property | grep -c '@'` → 0 con el usuario demo y una propiedad cargados. Evidencia: 0 con la app en local y dos propiedades del usuario demo, una activa y una inactiva; la inactiva no aparece
- [x] El detalle muestra el nombre del anfitrión. Evidencia: `DetailContainerCard.test.jsx` y navegador a 375 y 1280 px («Anfitrión: Demo»). Para llegar al detalle se completó `images` en la respuesta del catálogo, porque la home todavía se rompe con una propiedad (T-012)

## Notas de implementación
- Tests que reproducen la falla, en el primer commit: `DataExposureIntegrationTest` (4 de 8 casos fallan sin el arreglo) y `DetailContainerCard.test.jsx`. Por ejemplo, un perfil ajeno:
  ```
  expected: 403 FORBIDDEN
   but was: 200 OK
  ```
- `PropertyResponse.username` se reemplazó por `hostName`: solo el nombre, sin apellido. Si falta, «Anfitrión».
- ADMIN también ve las propiedades inactivas: `AdminPanel` muestra su estado.
- Una propiedad inactiva responde 404, igual que una inexistente.
- `AuthorizationIntegrationTest` creaba su propiedad de catálogo inactiva sin querer; ahora la crea activa. Los tests unitarios que leían `username` pasan a `hostName`.
- Apilado sobre el PR #19 (T-018): se mergea después, con la base en `main`.
- Pendiente: revisión independiente y merge.

## Resultado
- PR: [PR #20](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/20) · Qué cambió: el catálogo muestra el nombre del anfitrión y no su mail, cada usuario lee solo su perfil y las propiedades inactivas quedan ocultas · Pendientes → fotos de propiedades inactivas (Backlog)
