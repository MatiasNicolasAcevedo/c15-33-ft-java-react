# T-048 · Actualizar Spring Boot 3.2 a 3.5
- Estado: Hecha (PR #54 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: Backlog, después de la 4
- Rama: `claude/project-thread-bpg5ln`, asignada por el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: [0002](../adr/0002-migration-path.md)
- Revisa: 🧠 sesión nueva

## Por qué
Spring Boot 3.2 no recibe arreglos desde fines de 2024. La guía oficial de Boot 4 pide pasar antes por el último 3.5.x.

## Objetivo
El back corre sobre el último 3.5.x, sin avisos de código obsoleto y sin cambios para quien usa la app o ya tiene datos.

## Alcance
- Incluye: Spring Boot 3.5.16, springdoc compatible y reemplazo de lo que 3.5 marca como obsoleto.
- **No incluye:** Java 21, Boot 4, jjwt 0.13 ni cambios en el esquema.

## Leer antes
- `backend/pom.xml`, `docs/adr/0002-migration-path.md`
- Notas oficiales de [3.3](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.3-Release-Notes), [3.4](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.4-Release-Notes) y [3.5](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.5-Release-Notes)

## Tests
- La suite completa, sin tocar los tests que fallen por el salto: se corrige el código.
- Arrancar sobre una base creada por la versión anterior y comparar esquema y datos.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja
- [x] El back compila sin avisos de código obsoleto
- [x] Una base creada con 3.2.12 conserva esquema y datos al arrancar con 3.5.16
- [x] Pruebas de punta a punta en verde
- [x] README, AGENTS, STATUS y ADR con las versiones nuevas

## Notas de implementación
- **3.5 tampoco tiene ya soporte gratuito:** [3.5.16 es su última versión](https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now/) (2026-06-25). Este salto acerca a Boot 4, no devuelve el soporte.
- Con solo cambiar la versión, fallaron 2 de 430 tests. Ninguno se modificó:
  - `services[0]`: Spring 6.2 arma listas con índices. Con huecos o índices altos daba 500 (`services[1]`, `services[300]`). `PropertyController` rechaza esos nombres con 400 y el campo. Test nuevo con 7 variantes, en alta y edición.
  - Más partes de las que admite Tomcat: Spring 6.2 lo informa como exceso de peso (413). `GlobalExceptionHandler` conserva el 400.
- Un nombre con índice ahora da 400 también cuando antes se ignoraba, como `keptImageIds[0]`. El front no los manda.
- Tomcat sigue fijado en 10.1.63: Boot 3.5.16 trae 10.1.55. Testcontainers ya no se fija: Boot trae 1.21.4.
- Reemplazos: `AntPathRequestMatcher` → `PathPatternRequestMatcher` (mismas rutas), `@GenericGenerator` → `@UuidGenerator`, `@MockBean` → `@MockitoBean`.
- springdoc 2.2.0 → 2.10.3, compilado contra Boot 3.5.16. El contrato pasa de OpenAPI 3.0.1 a 3.1.0 y describe más validaciones.
- [CVE-2026-59414](https://spring.io/security/cve-2026-59414) (crítica, sin arreglo gratuito en 3.5) afecta a `EndpointRequest` y `PathRequest`: el back no los usa.
- Al arrancar, Hibernate avisa que `hibernate.dialect` ya no hace falta. Se dejó: sin él elige la versión de MySQL y podría cambiar el esquema.

## Resultado  _(al cerrar)_
- `verify.sh` en verde: 438 tests del back (95,73 % de líneas, antes 95,61 %) y 404 del front, que no cambió.
- Punta a punta contra `dev.sh`: 46 pruebas en verde, en 1280 y 375 px.
- Base creada y sembrada con 3.2.12: al arrancar con 3.5.16, el esquema, los datos y `GET property` quedaron idénticos.
- PR: [PR #54](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/54) · Pendientes → Boot 4 (Backlog)
