# T-052 · Actualizar jjwt 0.11 a 0.13
- Estado: En revisión · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `claude/jjwt-0-13-179810171911809`, nombre que acepta el entorno (apilada sobre T-051) · Depende de: T-051 · Spec/ADR: [0002](../adr/0002-migration-path.md), [0003](../adr/0003-jwt-stateless-auth.md)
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
- [x] Un token emitido con 0.11.5 vale con 0.13.0, y al revés
- [x] Los tokens inválidos siguen dando 401 `application/problem+json`
- [x] `./scripts/verify.sh --server` pasa y la cobertura no baja
- [x] El código compila sin avisos de jjwt

## Notas de implementación
- 0.13.0 es la última publicada; 0.14 todavía no salió.
- El algoritmo sigue fijo en HS256 al emitir. Los tests nuevos pasaban ya con 0.11.5: fijan el comportamiento antes de actualizar.
- Un pedido con cada uno de 61 tokens, casi todos raros, contra las dos versiones: 49 responden igual. Las otras 12 son de tokens firmados con la clave del back, así que nadie de afuera puede armarlos:
  - 11 pasan a dar 401, 10 que antes valían y uno que daba 500: campos repetidos, `crit` desconocido y tipos equivocados, entre otros.
  - Uno con texto después del JSON de los claims daba 401 y ahora vale.
- La revisión encontró una diferencia que no necesita la clave: un encabezado que es JSON pero no un objeto (`[]`, `"a"` o `1`) daba 500 y ahora da 401.

## Resultado
- `verify.sh --server` en verde: 452 tests, 95,78 % de líneas. El front no cambió.
- Un token emitido por cada versión, probado contra la otra: 200 en los dos sentidos, con el mismo encabezado y los mismos campos.
- PR: [PR #58](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/58) · Pendientes → token sin `exp` (Backlog)
