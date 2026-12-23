# T-038 · Agregar reservas a la API
- Estado: Hecha (PR #43 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-wnpic1` (la que asignó el entorno, en lugar de `feat/T-038-reservations-api`) · Depende de: — · Spec/ADR: [spec de reservas](../specs/reservations.md)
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 301 → 378 tests del back (92,50 % → 93,59 % de líneas) y 171 del front, sin cambios
- [x] Todos los criterios de la spec marcados «API» tienen su test. Evidencia: `ReservationIntegrationTest` (34) y `ReservationServiceImpTest` (21)
- [x] `GET property/{id}/reserved-dates` no incluye ningún dato del huésped. Evidencia: `reservedDates_whenAnonymous_…` compara el JSON completo
- [x] Con una base creada antes del cambio, la app levanta y conserva los datos. Evidencia: MySQL con usuario, propiedad y foto creados por la app de `main` (3593955); con esta rama levanta sin errores, el catálogo es idéntico y se puede reservar

## Notas de implementación  
- Borrados: las claves foráneas tienen `ON DELETE CASCADE` (`@OnDelete`), así que no hizo falta tocar `PropertyServiceImp.delete` ni `UserServiceImp.delete`, y no queda una ventana en la que una reserva nueva impida el borrado de la propiedad.
- Concurrencia: el test retiene la fila de la propiedad hasta que los dos pedidos esperan. Comprobado que falla con `[201, 201]` si se quita `@Lock` y también si se agrega una lectura antes del bloqueo.
- Fechas: los tests de reservas pasan también con la JVM en `America/Argentina/Buenos_Aires`; no se corren de día.
- Una fecha imposible (`2026-13-45`) daba 400 sin `errors`. `GlobalExceptionHandler` ahora nombra el campo, y vale para todos los endpoints con JSON.
- La primera foto se busca solo por id: leer `property.getImages()` traería el contenido de todas. Ordena por id, el orden que hoy devuelve el catálogo. **T-037 cambia ese orden:** el segundo en mergear tiene que ordenar `ImageRepository.findIdsByProperties` por la posición nueva.

## Resultado  
- Qué cambió: cuatro endpoints de reservas, tabla nueva y `errors` en los 400 que detecta un servicio · Pendientes → pantallas (T-039)
