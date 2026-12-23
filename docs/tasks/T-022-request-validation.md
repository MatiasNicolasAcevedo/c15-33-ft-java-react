# T-022 · Validar los datos de registro y de propiedades en la API
- Estado: En revisión · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 2
- Rama: `claude/project-thread-s9aljv` (asignada por la nube, en lugar de `fix/T-022-request-validation`) · Depende de: T-017, T-018
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), H-6. El registro acepta mail y contraseña vacíos (201 con token) y el alta de propiedad acepta un precio de -5 (201). La validación existe solo en el front.

## Objetivo
La API rechaza con 400 y el campo indicado los datos que el formulario ya considera inválidos.

## Alcance
- Incluye: Bean Validation en registro, login, alta y edición; mismas reglas que el front (mail válido; contraseña de 8 o más, con mayúscula y número); precio mayor a 0; largos máximos; límite de tamaño y cantidad de imágenes; errores por campo en el ProblemDetail.
- **No incluye:** límite de intentos de login (queda en Backlog), cambios de esquema.

## Leer antes
- `backend/src/main/java/com/clonair/back/security/request/RegisterRequest.java`
- `backend/src/main/java/com/clonair/back/property/PropertyController.java`
- `backend/src/main/java/com/clonair/back/common/error/GlobalExceptionHandler.java`

## Tests
- **Primero los tests que fallan**: registro vacío, mail inválido, contraseña corta y precio negativo → 400 con el campo.
- El usuario demo se sigue creando (`seed-demo.sh`).

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 213 tests del back y 43 del front en verde; el back sube de 92,39 % a 92,55 % y el front de 56,24 % a 56,70 %
- [x] `./scripts/seed-demo.sh` sigue en verde. Evidencia: 2026-12-22, con `dev.sh`, usuario demo creado y login correcto

## Notas de implementación
- Sin el arreglo fallan 48 de los 50 casos; por ejemplo:
  ```
  expected: 400 BAD_REQUEST
   but was: 201 CREATED
  ```
- Los textos que no entraban en la columna daban 500. La descripción guarda 255 caracteres, aunque el formulario permitía 500: se alineó el formulario, porque ampliar la columna cambia el esquema.
- Máximos elegidos acá, porque la tarea no los fijaba: precio 1.000.000; 10 fotos de 10 MB.
- El login no aplica las reglas de la contraseña: dejaría afuera cuentas anteriores.
- De la revisión: `services[0]` y una subida mal formada daban 500, y cada selección de fotos se sumaba a la anterior sin poder quitarlas. Corregidos, con tests que fallaban antes.
- Probado también sobre Spring Boot 3.2.12 (T-025).
- Pendiente: revisión independiente y merge, después de #23, #24, #25 y el de T-021.

## Resultado
- PR: [PR #27](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/27) · Qué cambió: la API rechaza con 400 los datos inválidos e indica cada campo en `errors` · Pendientes → descripción de más de 255 caracteres y errores por campo en los formularios (Backlog)
