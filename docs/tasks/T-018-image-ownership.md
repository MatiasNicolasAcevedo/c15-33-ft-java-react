# T-018 · Restringir la escritura de imágenes a su dueño y a formatos de imagen
- Estado: En revisión · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-0zbgko` (asignada por la nube, en lugar de `fix/T-018-image-ownership`) · Depende de: T-010, T-031
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), H-2 y H-3. `ImageController` no controla dueño: con un token `USER` se probó `PUT /img/{id}` (200) y `DELETE /img/{id}` (204) sobre la imagen de otro. `PUT` acepta `text/html` y `GET /img/{id}`, que es público, lo sirve como HTML. Pedir una imagen inexistente da 500. Las respuestas de escritura devuelven la entidad JPA y con ella datos sensibles del dueño, incluidos los de su credencial.

## Objetivo
Solo el OWNER de la propiedad modifica o borra sus imágenes; solo se aceptan JPEG, PNG y WebP; una imagen inexistente da 404; ninguna respuesta expone datos del usuario.

## Alcance
- Incluye: `PUT`/`DELETE /img/{id}` con control de dueño (403 si es ajena); `POST /img` y `POST /img/multi`: el front no los usa, eliminarlos o restringirlos a OWNER sin devolver la entidad; validar tipo por contenido (firma), no solo por el `Content-Type` del cliente, también en alta y edición de propiedad; 404 en lugar de 500; respuestas sin entidades JPA (DTO mínimo o 204).
- **No incluye:** mover imágenes fuera de la DB, miniaturas, contrato con el front (T-012).

## Leer antes
- `backend/src/main/java/com/clonair/back/image/ImageController.java`
- `backend/src/main/java/com/clonair/back/image/ImageServiceImp.java`
- `backend/src/main/java/com/clonair/back/security/config/SecurityConfig.java`
- `backend/src/main/java/com/clonair/back/common/error/`

## Tests
- **Primero los tests que fallan**: USER y otro OWNER hacen PUT y DELETE sobre una imagen ajena → 403 y la imagen no cambia.
- **También primero**: con una imagen asociada a una propiedad, ninguna respuesta de `/img` (dueño incluido) contiene datos del usuario, de la propiedad ni de su credencial.
- El dueño → 200/204.
- HTML declarado como `text/html` y HTML declarado como `image/png` → 400.
- GET de imagen inexistente → 404 `application/problem+json`.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 146 tests del back y 6 del front en verde; back 91,81 % de líneas (605/659), antes 88,25 %
- [ ] Ningún endpoint de escritura de `/img` funciona con un token USER. Evidencia: `writes_whenImageBelongsToAnotherOwner_return403AndKeepImage` y `looseUploads_whenAuthenticated_areNotAvailable`
- [ ] Ninguna respuesta de `/img` incluye la entidad `Image` ni sus bytes en JSON. Evidencia: `replaceAndDelete_whenOwner_return204WithoutBody`; ningún método de `ImageController` devuelve `Image`

## Notas de implementación
- Test que reproduce la falla: `ImageOwnershipIntegrationTest`, en el primer commit. Sin el arreglo fallan sus 16 casos; por ejemplo:
  ```
  writes_whenImageBelongsToAnotherOwner_return403AndKeepImage
  expected: 403 FORBIDDEN
   but was: 200 OK
  ```
- `POST /img` y `POST /img/multi` se eliminaron: sin una propiedad, la imagen no tiene dueño.
- El tipo guardado sale de la firma del contenido (`ImageFormat`), en un único lugar que usan el alta, la edición y el reemplazo.
- Las filas anteriores con un tipo no permitido se sirven como descarga; no se tocan datos de la base.
- Apilado sobre el PR #18 (T-017): se mergea después, con la base en `main`.
- Pendiente: revisión independiente y merge.

## Resultado
- PR: [PR #19](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/19) · Qué cambió: solo el dueño modifica o borra sus fotos, solo se aceptan JPEG, PNG y WebP, y `/img` no devuelve datos internos · Pendientes → foto nueva al editar (T-030); contrato de URLs (T-012)
