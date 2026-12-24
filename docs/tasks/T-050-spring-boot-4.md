# T-050 · Actualizar Spring Boot 3.5 a 4.2
- Estado: En revisión · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `claude/project-thread-yze8bz`, asignada por el entorno (desde `main` actualizado) · Depende de: T-048 · Spec/ADR: [0002](../adr/0002-migration-path.md)
- Revisa: 🧠 sesión nueva

## Por qué
Spring Boot 3.5 perdió el soporte gratuito el 2026-06-30: las fallas de seguridad nuevas ya no se corrigen.

## Objetivo
El back corre sobre una versión con soporte gratuito, sin cambios para quien usa la app o ya tiene datos.

## Alcance
- Incluye: Spring Boot 4.2.1 y lo que trae (Spring 7.1, Security 7.2, Hibernate 7.4, Jackson 3, Tomcat 11), springdoc 3.3.1 y Testcontainers 2.
- **No incluye:** Java 21, jjwt 0.13, cambios en el esquema ni pasar los tests a `RestTestClient`.

## Leer antes
- `backend/pom.xml`, `docs/adr/0002-migration-path.md`
- [Guía oficial de migración a 4.0](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide), notas de [4.1](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.1-Release-Notes) y [anuncio de 4.2](https://spring.io/blog/2026/11/19/spring-boot-4-2-0-available-now/)

## Tests
- La suite completa. En los tests cambian solo imports, anotaciones y métodos renombrados, no lo que comprueban.
- Arrancar sobre una base creada por la versión anterior y comparar esquema, datos y respuestas de la API.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja
- [x] El código de la app compila sin avisos de código obsoleto
- [x] Una base creada con 3.5.16 conserva esquema y datos al arrancar con 4.2.1
- [x] Los permisos no cambian
- [x] Pruebas de punta a punta en verde
- [x] README, AGENTS, STATUS y ADR con las versiones nuevas

## Notas de implementación
- **4.2 y no 4.1:** [4.2 tiene soporte gratuito hasta el 2027-12-31](https://api.spring.io/projects/spring-boot/generations) y 4.1 hasta el 2027-07-31. 4.2.1 ya es una versión con correcciones, y springdoc 3.3.1 está compilado contra 4.2.
- Con los imports al día fallaron 30 de 438 tests, por dos cambios de comportamiento. Se corrigió el código, no los tests:
  - Los errores salían sin `type`, y los que arma Spring también sin `instance`. `ApiProblems.withDefaults` los completa. Test nuevo con 404, 405 y 415.
  - `/actuator/health` sumaba los nombres de dos grupos y aparecían `/actuator/health/liveness` y `/readiness` para quien tiene sesión. `management.endpoint.health.probes.enabled=false` lo deja como antes. Test nuevo sobre `application.properties`.
- `@Cascade` de Hibernate está marcado para quitar: `Property` usa `cascade` de JPA. El esquema es el mismo.
- Tomcat ya no se fija a mano: Boot trae 11.0.30.
- De la revisión: Tomcat 11 lanza una excepción ante un parámetro mal codificado, que 10.1 ignoraba. Daba 500 y dejaba el valor en el log, también una contraseña. `GlobalExceptionHandler` responde 400 sin registrarlo, o 413 si el formulario es demasiado grande. El test nuevo fallaba con 500.
- Diferencias aceptadas, ninguna con efecto en el front:
  - Un JSON con texto después del cierre da 400; antes se ignoraba.
  - Los parámetros mal codificados o demasiados dan 400, y un formulario de más de 2 MB, 413; antes se ignoraban.
  - El título del 413 es «Content Too Large»; antes, «Payload Too Large».
  - `TRACE` da 405 y `Content-Type: application/*` da 415; antes, 400.
  - Los campos de los errores y de `location` salen en orden alfabético.
  - Para `@NotBlank`, un texto que es solo `\u2003` (un espacio) está vacío, y uno que es solo `\u0000` o `\u0001`, no; antes era al revés.
- Los tests compilan con avisos: `TestRestTemplate` está marcado para quitar. Anotado en el Backlog.

## Resultado
- `verify.sh` en verde: 443 tests del back (95,78 % de líneas, antes 95,73 %) y los del front.
- Punta a punta contra `dev.sh`: 54 pruebas en verde, en 1280 y 375 px.
- Base creada y sembrada con 3.5.16: al arrancar con 4.2.1, el esquema y los datos (105 filas) quedaron idénticos. Dos bases vacías, una con cada versión, dan el mismo esquema.
- Los mismos 280 pedidos contra las dos versiones, sin sesión, con un token inválido y con cada rol: sin diferencias de permisos; las demás están arriba. `/v3/api-docs` es idéntico.
- PR: [PR #56](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/56) · Pendientes → `RestTestClient` y jjwt (Backlog)
