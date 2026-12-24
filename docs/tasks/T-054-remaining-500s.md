# T-054 · Corregir los errores 500 que quedaban en el back
- Estado: Hecha · Prioridad: P2 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `claude/project-thread-08ojqh`, nombre asignado por el entorno (desde `main` actualizado) · Depende de: T-053 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Las revisiones anteriores dejaron en el Backlog casos en los que la API responde 500, como si fallara el servidor, cuando el problema está en el pedido o en una fila incompleta.

## Objetivo
Ninguno de esos casos da 500 ni acepta un dato inválido.

## Alcance
- Incluye: token firmado sin `exp`, propiedad sin dueño, `%` mal formado en un `PUT` de formulario, `guests` 1.9 o fuera de rango y huésped borrado mientras reserva.
- **No incluye:** cambios de esquema, como hacer obligatorio el dueño de una propiedad.

## Tests
- Primero, un test por caso que reproduzca la falla.

## Criterios de aceptación
- [x] Un token firmado con la clave del back pero sin `exp` da 401. Evidencia: `JwtServiceTest`, `ErrorHandlingIntegrationTest`
- [x] Con una propiedad sin dueño, el catálogo y su detalle dan 200; editarla o borrarla sin ser ADMIN, 403. Evidencia: `PropertyLifecycleIntegrationTest`
- [x] Un formulario mal codificado en PUT, PATCH o DELETE da un 4xx con el formato de siempre. Evidencia: `ErrorHandlingIntegrationTest`
- [x] `guests` inválido, reserva de una propiedad sin dueño y huésped borrado mientras reserva dan 400, 404 y 401. Evidencia: `ReservationIntegrationTest`, desde T-047
- [x] `./scripts/verify.sh --server` pasa y la cobertura no baja

## Notas de implementación
- Los tres casos de reservas ya estaban corregidos y probados desde T-047; faltaba quitarlos del Backlog.
- Antes del cambio fallaban 5 casos: el token sin `exp`, en `JwtServiceTest` (`NullPointerException`) y por HTTP (500 en lugar de 401); la propiedad sin dueño (500 en el catálogo); y `%` y `%ZZ` en un `PUT` (500 en lugar de 401).
- El 500 del formulario salía de un filtro de Spring que lee los de PUT, PATCH y DELETE antes que la app y que la seguridad. Ningún endpoint los usa, así que se desactiva con `spring.mvc.formcontent.filter.enabled=false`. Un formulario mal codificado responde ahora lo mismo que uno bien formado: 401 sin sesión, y con sesión 415 en `PUT property/{id}` y `PUT user/{id}`. El Backlog proponía 400.
- Editar o borrar una propiedad sin dueño también fallaba, por el mismo motivo que el catálogo. La regla queda en un solo lugar, `Property.isOwnedBy`, que también usan las fotos.

## Resultado
- `verify.sh --server` en verde: 460 tests, 95,91 % de líneas (antes, 452 y 95,78 %). El front no cambió.
- PR: [PR #60](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/60) · Pendientes → test de las fotos de una propiedad sin dueño, en el Backlog
