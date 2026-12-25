# T-059 · Que la API acepte solo JSON
- Estado: En revisión · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4; sale de la revisión de otro proyecto con el mismo stack
- Rama: `claude/project-thread-q3gmtc`, nombre asignado por el entorno (desde `main` actualizado) · Depende de: T-050 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Desde T-050 (Spring Boot 4.2), la API también lee cuerpos `application/yaml`, sin que nadie lo haya pedido: springdoc trae la biblioteca y Spring la activa sola. El ingreso y el registro son públicos, y leer un texto largo en YAML tarda cada vez más que en proporción a su tamaño: unos pocos pedidos sin sesión saturan el servidor.

## Objetivo
La API lee y responde solo JSON, además de los formularios con fotos y las imágenes.

## Alcance
- Incluye: quitar el conversor de YAML de Spring MVC.
- **No incluye:** sacar la biblioteca (springdoc la usa para `/v3/api-docs.yaml`), limitar el tamaño de los cuerpos JSON ni los intentos de login (Backlog, H-7).

## Tests
- Primero, un test que reproduzca la falla.

## Criterios de aceptación
- [x] `POST /v1/api/auth/login` y `/register` con `application/yaml` dan 415 con el formato de siempre, y el registro no crea la cuenta. Evidencia: `yamlBody_whenAnonymous_returns415`, en `ErrorHandlingIntegrationTest`
- [x] Pedir una respuesta solo en YAML da 406. Evidencia: `response_whenOnlyYamlIsAccepted_returns406`
- [x] La documentación de la API sigue saliendo en JSON y en YAML, y Swagger y health responden 200. Evidencia: `apiDocs_areServedInJsonAndYaml` y el jar levantado
- [x] `./scripts/verify.sh` pasa y la cobertura no baja

## Notas de implementación
- Antes del cambio fallaban 3 casos: el registro en YAML daba 201 (dos variantes del encabezado) en lugar de 415, y el catálogo en YAML, 200 en lugar de 406.
- Medido en la nube, jar contra jar, con un solo texto sin espacios como contraseña:

  | Cuerpo | Antes | Después |
  |---|---|---|
  | YAML, 0,5 MB | 401 en 0,28 s | — |
  | YAML, 1 MB | 401 en 0,76 s | 415 en 0,03 s |
  | YAML, 3 MB | 401 en 3,2 s | 415 en 0,01 s |
  | YAML, 3 MB, 8 pedidos a la vez | 401 en unos 11 s cada uno | — |
  | JSON, 3 MB | 401 en 0,10 s | sin cambios |

- Antes y después dan 415 `application/x-yaml`, `text/yaml`, `+yaml`, XML, CBOR y texto plano.
- `v0.1.0` no debería tener el problema: su commit usa Spring Boot 3.2.12, y Spring recién lee YAML desde la 6.2. Es por versiones, no se probó.
- También se probó una falla de otro proyecto con el mismo stack: una contraseña de más de 72 bytes delataba qué emails están registrados. Acá no pasa: con 71, 72, 73, 80 y 5000 letras el ingreso da el mismo 401, exista o no la cuenta.

## Resultado
- `verify.sh` en verde: 469 tests del back, 96,03 % de líneas (antes, 465 y 96,01 %). El front no cambió.
- PR: [PR #66](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/66) · Pendientes → ninguno
