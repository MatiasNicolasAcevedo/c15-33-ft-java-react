# T-052 · Actualizar jjwt 0.11 a 0.13
- Estado: Pendiente · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `build/T-052-jjwt`, o la que acepte el entorno · Depende de: T-051 · Spec/ADR: [0002](../adr/0002-migration-path.md), [0003](../adr/0003-jwt-stateless-auth.md)
- Revisa: 🧠 sesión nueva

## Por qué
jjwt 0.11.5 es de 2022. La librería crea y valida los tokens de sesión: 0.12 y 0.13 corrigen fallas y rechazan tokens ambiguos.

## Objetivo
jjwt 0.13.0, sin métodos obsoletos, y las sesiones abiertas siguen valiendo.

## Alcance
- Incluye: las tres dependencias con una propiedad `jjwt.version`, `JwtService` y los tests que arman tokens.
- **No incluye:** cambiar el algoritmo, los claims, la duración ni dónde guarda el token el front (S-8).

## Leer antes
- `backend/src/main/java/com/clonair/back/security/jwt/`, [cambios de jjwt](https://github.com/jwtk/jjwt/blob/master/CHANGELOG.md)

## Tests
- Primero, con 0.11.5: un token fijo firmado por esa versión, que la nueva tiene que aceptar.
- Tokens que deben fallar: vencido, otra firma, sin firma (`alg: none`), otro algoritmo y mal formado.

## Criterios de aceptación
- [ ] Un token emitido con 0.11.5 vale con 0.13.0, y al revés
- [ ] Los tokens inválidos siguen dando 401 `application/problem+json`
- [ ] `./scripts/verify.sh --server` pasa y la cobertura no baja
- [ ] El código compila sin avisos de jjwt
