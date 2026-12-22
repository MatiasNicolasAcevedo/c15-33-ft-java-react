# T-022 · Validar los datos de registro y de propiedades en la API
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 2
- Rama: `fix/T-022-request-validation` · Depende de: T-017, T-018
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `./scripts/seed-demo.sh` sigue en verde

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
