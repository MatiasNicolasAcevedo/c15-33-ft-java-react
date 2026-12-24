# T-053 · Pasar los tests del back a RestTestClient
- Estado: Pendiente · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `test/T-053-rest-test-client`, o la que acepte el entorno · Depende de: T-052 · Spec/ADR: [0002](../adr/0002-migration-path.md)
- Revisa: 🧠 sesión nueva

## Por qué
Spring Boot 4.2 [marca `TestRestTemplate` para quitar](https://spring.io/blog/2026/11/19/spring-boot-4-2-0-available-now/) y lo usan los 10 tests de integración del back.

## Objetivo
Los tests de integración usan `RestTestClient` y compilan sin avisos, comprobando lo mismo que ahora.

## Alcance
- Incluye: las 10 clases que usan `TestRestTemplate`, el `pom.xml` y la guía de `docs/TESTING.md`.
- **No incluye:** cambiar el código de la app, agregar casos ni quitar aserciones.

## Tests
- Misma cantidad de tests antes y después, clase por clase.
- Romper a propósito tres reglas de la app (un permiso, una validación y el formato de un error) y comprobar que los tests lo detectan.

## Criterios de aceptación
- [ ] Ningún test usa `TestRestTemplate` y la compilación no da avisos
- [ ] La cantidad de tests por clase no baja y ninguna aserción se debilita
- [ ] `./scripts/verify.sh --server` pasa y la cobertura no baja
