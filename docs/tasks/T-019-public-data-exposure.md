# T-019 · Dejar de exponer mails y perfiles ajenos
- Estado: Lista · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `fix/T-019-public-data-exposure` · Depende de: T-010, T-031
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `curl -s localhost:8080/v1/api/property | grep -c '@'` → 0 con el usuario demo y una propiedad cargados
- [ ] El detalle muestra el nombre del anfitrión

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
