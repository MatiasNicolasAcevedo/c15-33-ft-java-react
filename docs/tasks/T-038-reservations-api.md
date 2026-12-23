# T-038 · Agregar reservas a la API
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-038-reservations-api` (desde `main` actualizado) · Depende de: — · Spec/ADR: [spec de reservas](../specs/reservations.md)
- Revisa: 🧠 sesión nueva

## Por qué
Un clon de Airbnb sin reservas parece incompleto: es lo primero que se busca. Hasta T-028 el front mostraba reservas inventadas. El dueño acepta partes simuladas (2026-12-23); hacer reales las fechas y simular solo el pago cuesta poco más y muestra reglas de negocio, concurrencia y permisos en el back.

## Objetivo
La API crea, lista y cancela reservas, sin superponer fechas y sin exponer datos de otros huéspedes.

## Alcance
- Incluye: lo que define la [spec](../specs/reservations.md): entidad, cuatro endpoints, reglas y códigos de error.
- **No incluye:** pagos, precios por temporada, aprobación del anfitrión, mails ni pantallas (T-039).
- Ojo: `BadRequestException` hoy no lleva `errors`; hace falta para el máximo de huéspedes.

## Leer antes
- [`docs/specs/reservations.md`](../specs/reservations.md)
- `backend/AGENTS.md`
- `backend/src/main/java/com/clonair/back/property/PropertyServiceImp.java`, `user/UserServiceImp.java` (borrados)
- `PermissionMatrixIntegrationTest`

## Archivos previstos
- crear: `backend/src/main/java/com/clonair/back/reservation/` · modificar: `PropertyController` (fechas ocupadas), borrados de propiedad y usuario, matriz de permisos y `docs/ARCHITECTURE.md`

## Tests
- Unitarios de las reglas, con un `Clock` fijo.
- Integración con MySQL: cada código de error de la spec, fechas contiguas permitidas y dos pedidos simultáneos por HTTP al endpoint real, por las mismas fechas (solo uno da 201).
- Borrar una propiedad o un usuario con reservas no falla ni borra lo ajeno.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] Todos los criterios de la spec marcados «API» tienen su test
- [ ] `GET property/{id}/reserved-dates` no incluye ningún dato del huésped
- [ ] Con una base creada antes del cambio, la app levanta y conserva los datos

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
