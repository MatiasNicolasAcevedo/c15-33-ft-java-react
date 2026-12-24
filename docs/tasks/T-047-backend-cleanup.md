# T-047 · Limpiar restos y registros del back
- Estado: Hecha (PR #53 mergeado) · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: Backlog, después de la 4
- Rama: `claude/project-thread-rt4pf1`, asignada por el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: [reservas](../specs/reservations.md)
- Revisa: 🧠 sesión nueva

## Por qué
El Backlog acumuló detalles chicos del back: configuración que Spring ignora, archivos de un despliegue que no se usa, dos errores 500 al reservar y fotos de propiedades despublicadas que cualquiera puede abrir. Cada uno es menor, pero son lo primero que ve quien lee el código.

## Objetivo
El back no tiene configuración sin efecto ni restos, y los casos conocidos que daban 500 responden con su código.

## Alcance
- Incluye, del Backlog: `swagger-models` (D-2), restos WAR (A-11), `System.out` (A-10), `show-sql` y Hikari (A-6, A-7), `engines` (V-2), `.gitattributes`, `APP_PORT` (X-2), fotos de propiedades inactivas (T-019), los dos 500 y la validación de `guests` (T-038), y `dev.sh` al cortarlo (T-037).
- El front pide con el token las fotos de una propiedad inactiva: sin eso, el dueño dejaría de verlas.
- **No incluye:** cambios de esquema, versiones mayores, textos y demo (T-045) ni formularios (T-046).

## Leer antes
- `backend/AGENTS.md`, `docs/specs/reservations.md`
- `image/ImageServiceImp.java`, `reservation/ReservationServiceImp.java`, `common/error/GlobalExceptionHandler.java`

## Archivos previstos
- modificar: los anteriores, `application.properties` y su `.example`, `docker-compose.yml`, `pom.xml`, `scripts/dev.sh` y las pantallas con fotos · crear: `.gitattributes`, `shared/PropertyPhoto`

## Tests
- Primero los que fallan: `ReservationIntegrationTest`, `ImageOwnershipIntegrationTest` y `ApplicationPropertiesTest` (nuevo).
- Front: `PropertyPhoto.test.jsx` y un caso en cada pantalla que muestra fotos de una propiedad inactiva.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-24, 418 tests del back (95,49 % de líneas; antes 95,15 %) y, con T-045 incorporada, 393 del front (95,05 %; antes 94,98 %)
- [x] Las fotos de una propiedad inactiva dan 404 sin sesión y a usuarios ajenos; las ven su dueño, un ADMIN y quien tiene un viaje ahí. Evidencia: `ImageOwnershipIntegrationTest` y, en el navegador, «Propiedades», detalle, edición y «Mis viajes» muestran la foto a 375 y 1280 px
- [x] Reservar mientras se borra la cuenta da 401; una propiedad sin dueño, 404; `guests` 1.9 y 99999999999, 400 con `errors`. Evidencia: `ReservationIntegrationTest`
- [x] Sin variables, el back usa el puerto 8080 y no muestra SQL. Evidencia: `ApplicationPropertiesTest`
- [x] `grep -rn "System.out" backend/src/main` no devuelve nada, y no quedan `ServletInitializer` ni `webapp/`
- [x] `dev.sh` termina al cortarlo mientras espera al back, sin correr el seed. Evidencia: código 143 con `TERM` y 130 con `INT`; antes seguía vivo y corría el seed
- [x] `git add --renormalize .` no cambia ningún archivo
- [x] Punta a punta en verde, a 375 y 1280 px. Evidencia: 42 pruebas contra `dev.sh`

## Notas de implementación  _(las completa quien implementa)_
- Antes del cambio fallaban 7 casos: foto de una propiedad inactiva, `200`; huésped borrado (`Cannot add or update a child row`) y propiedad sin dueño, `500`; `guests` 1.9, `201`; número fuera de rango, 400 sin `errors`; `Could not resolve placeholder 'APP_PORT'`, y propiedades de la base que no existen.
- A-10 ya estaba resuelto por tareas anteriores: no quedaba ningún `System.out`.
- Hikari: `max-active`, `max-idle`, `min-idle`, `max_allowed_packet` y `dbname` nunca tuvieron efecto y se quitaron; el pool sigue en 10 conexiones, como hasta ahora. Solo `max-wait` tenía un sentido claro y pasó a `connection-timeout` (20 s; el valor por defecto es 30).
- `SHOW_SQL` es una variable nueva: activada en el `.example` y en compose, apagada si falta. Un `env.properties` anterior deja de mostrar SQL hasta agregarla.
- La regla de visibilidad está solo en `Property.isVisibleTo`; la usan propiedades y fotos.
- Quien tiene un viaje, aunque lo haya cancelado, sigue viendo las fotos: «Mis viajes» muestra la portada (regla 8 de la spec).
- Las fotos sin propiedad, anteriores a T-018, siguen públicas: no hay dueño a quien consultar.
- `ACCEPT_FLOAT_AS_INT` se apaga para toda la API; `guests` es el único entero que llega por JSON.
- `dev.sh`: el trap de `INT` y `TERM` limpiaba pero no salía, y bash seguía con el script. Se comprobó con `docker`, `curl` y `mvnw` simulados, antes y después, con las dos señales. Para el script no hay infraestructura de tests.
- `engines` sigue lo que pide jsdom 31, el más exigente.

## Resultado  _(al cerrar)_
- PR: [PR #53](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/53) · Capturas: `etapa4/T-047/` de los archivos del proyecto · Pendientes → Backlog «De T-047»
