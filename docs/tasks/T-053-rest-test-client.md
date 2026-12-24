# T-053 · Pasar los tests del back a RestTestClient
- Estado: En revisión · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `claude/rest-test-client-179810197124847`, nombre que acepta el entorno (apilada sobre T-052) · Depende de: T-052 · Spec/ADR: [0002](../adr/0002-migration-path.md)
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
- [x] Ningún test usa `TestRestTemplate` y la compilación no da avisos
- [x] La cantidad de tests por clase no baja y ninguna aserción se debilita
- [x] `./scripts/verify.sh --server` pasa y la cobertura no baja

## Notas de implementación
- `ApiClient` (en los tests) envuelve `RestTestClient` y devuelve un `ResponseEntity`, como antes. Así las aserciones quedan iguales y en cada clase cambia solo cómo se hace el pedido.
- Salen del `pom.xml` `spring-boot-resttestclient` y `spring-boot-restclient`, que solo hacían falta para `TestRestTemplate`.

## Resultado
- `verify.sh --server` en verde: 452 tests, 95,78 % de líneas, con la misma cantidad por clase que antes. Los tests compilan sin avisos.
- Con tres reglas rotas a la vez (permiso de ADMIN, credenciales obligatorias y `instance` de los errores), los tests viejos y los nuevos fallan en los mismos 56 casos.
- PR: [PR #59](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/59) · Pendientes → ninguno
