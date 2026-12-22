# T-025 · Actualizar Spring Boot dentro de 3.2 y Tomcat
- Estado: Lista · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `./mvnw dependency:list | grep tomcat-embed-core` muestra una 10.1.x ≥ 10.1.35
- [ ] README y AGENTS con la versión nueva

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
