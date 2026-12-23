# T-025 · Actualizar Spring Boot dentro de 3.2 y Tomcat
- Estado: Hecha (PR #25 mergeado) · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 2
- Rama: `chore/T-025-spring-boot-patch` · Depende de: T-010, T-031
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), D-2. Spring Boot 3.2.0 trae Tomcat 10.1.16. El rango afectado por CVE-2025-24813 termina en 10.1.34, y Boot 3.2.12 (último parche de la línea) todavía trae 10.1.33.

## Objetivo
Quedar en el último parche de la línea actual con un Tomcat corregido, sin migración mayor.

## Alcance
- Incluye: `spring-boot-starter-parent` 3.2.12 y propiedad `tomcat.version` a la última 10.1.x; conservar la versión de Testcontainers que deje T-010.
- **No incluye:** Boot 3.5 o 4, Java 21, jjwt (Backlog, [ADR 0002](../adr/0002-migration-path.md)).

## Leer antes
- `backend/pom.xml`
- `docs/adr/0002-migration-path.md`

## Tests
- La suite completa del back; arranque con `dev.sh` y login demo.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja → `verify.sh` ✅ (118 tests del back y 6 del front); la cobertura no baja con la misma medición: 82,54 % antes y después. El número pasó a 80,92 % solo porque el código que genera Lombok dejó de contarse (ver Notas)
- [x] `./mvnw dependency:list | grep tomcat-embed-core` muestra una 10.1.x ≥ 10.1.35 → `tomcat-embed-core:jar:10.1.63`
- [x] README y AGENTS con la versión nueva

## Notas de implementación
- Rama real: `claude/project-thread-awy569` (asignada por el entorno), apilada sobre T-031.
- Tomcat 10.1.63 es la última 10.1.x publicada y corrige varias fallas posteriores a CVE-2025-24813 ([lista oficial](https://tomcat.apache.org/security-10.html)). Boot 3.2.12 trae 10.1.33, por eso queda la propiedad `tomcat.version`.
- Testcontainers sigue en 1.21.4: Boot 3.2.12 trae 1.19.8, incompatible con Docker 29.
- Cobertura: Boot 3.2.12 sube Lombok de 1.18.30 a 1.18.36, que marca su código generado con `@lombok.Generated`, y JaCoCo lo excluye. Salen de la cuenta 85 líneas (79 cubiertas y 6 no): 520/630 → 441/545. Con Boot 3.2.12 y Lombok 1.18.30 da exactamente 520/630 (82,54 %). Los tests son los mismos 118 y ninguna clase tiene más líneas sin cubrir que antes. No se volvió atrás Lombok ni se tocó el umbral (40 %).
- Cambio de comportamiento: Tomcat 10.1.63 acepta hasta 50 partes por formulario. Al publicar con 12 campos y un servicio, 38 fotos dan 201 y 39 dan 500 (antes, 60 daban 201). T-022 fija un máximo de 10 fotos y responde 400.
- Arranque con `dev.sh` en una copia limpia: Tomcat 10.1.63, health 200, registro y login demo OK, Swagger 200 y front 200.

## Resultado
- PR: [PR #25](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/25) · Qué cambió: Spring Boot 3.2.0 → 3.2.12 y Tomcat 10.1.16 → 10.1.63, sin cambios de código · Pendientes → Boot 3.5 (Backlog, ADR 0002)
