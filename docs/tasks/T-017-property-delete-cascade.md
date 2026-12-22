# T-017 · Evitar que borrar una propiedad elimine a su dueño
- Estado: En revisión · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-at6g2n` (asignada por la nube, en lugar de `fix/T-017-property-delete-cascade`) · Depende de: T-010, T-031
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), H-1. `Property.user` tiene `@Cascade(ALL)` (`property/Property.java:43-45`). Probado: `DELETE /property/{id}` por su dueño → 204, y después el login de ese dueño da 401 y sus otras propiedades desaparecen.

## Objetivo
Borrar una propiedad elimina la propiedad, su ubicación y sus imágenes; el usuario y sus demás propiedades quedan intactos.

## Alcance
- Incluye: quitar la cascada hacia `User`; revisar que `delete`, `save` y `update` sigan funcionando; que borrar un usuario (ADMIN) siga borrando sus propiedades.
- **No incluye:** cambios de esquema, Flyway, permisos.

## Leer antes
- `backend/src/main/java/com/clonair/back/property/Property.java`
- `backend/src/main/java/com/clonair/back/user/User.java` (`properties`)
- `backend/src/main/java/com/clonair/back/property/PropertyServiceImp.java` → `delete`
- `backend/src/test/java/com/clonair/back/security/AuthorizationIntegrationTest.java` (estilo)

## Tests
- **Primero el test que falla** (integración con MySQL): OWNER con dos propiedades borra una → 204, su login sigue dando 200 y la otra propiedad existe.
- ADMIN borra un usuario → sus propiedades se borran.
- Alta y edición de propiedad siguen devolviendo 201 y 200.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 121 tests del back y 6 del front en verde; back 88,25 % de líneas (556/630), antes 82,54 %
- [x] El primer commit contiene el test fallando (salida anotada en Notas). Evidencia: `e88f999`
- [x] Repetido con `curl` sobre la app levantada: tras borrar una propiedad, login 200 y la otra propiedad en el catálogo. Evidencia: `dev.sh`, dos altas 201, borrado 204, login 200 y solo la otra en `GET property`

## Notas de implementación
- Test que reproduce la falla: `PropertyLifecycleIntegrationTest`, en el primer commit. Sin el arreglo, 1 de 3 falla:
  ```
  delete_whenOwnerHasTwoProperties_keepsAccountAndOtherProperty:63
  expected: 200 OK
   but was: 401 UNAUTHORIZED
  ```
  La línea 63 es el login del dueño después de borrar una propiedad.

- Arreglo: `Property.user` queda sin cascada. `User.properties` la conserva, así que borrar un usuario sigue borrando sus propiedades.
- `AuthorizationIntegrationTest` creaba al dueño a través de la cascada; ahora lo guarda antes, con las mismas comprobaciones.
- Apilado sobre el PR #17 (T-031): se mergea después, con la base en `main`.
- Pendiente: revisión independiente y merge.

## Resultado
- PR: [PR #18](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/18) · Qué cambió: borrar una propiedad ya no toca la cuenta del dueño ni sus otras propiedades · Pendientes → ninguno
