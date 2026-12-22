# Estado del proyecto

_Actualizado: 2026-12-22 · T-023_

## Próximo paso exacto

1. 🧠 [T-031](tasks/T-031-rename-default-branch.md): revisar y mergear el [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17), que deja la CI y los documentos en `main`.
2. 🧠 [T-017](tasks/T-017-property-delete-cascade.md): borrar una propiedad hoy elimina la cuenta del dueño.
3. 🧠 [T-023](tasks/T-023-npm-safe-updates.md): revisar y mergear el [PR #24](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/24), después de los PR #17 a #23.

Para arrancar una sesión nueva: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` con la primera tarea disponible de `docs/BACKLOG.md`».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-22, con Docker 29: 118 tests del back (82,54 % de líneas, umbral 40 %) y 6 del front (1,65 %, umbral 1 %), lint y build |
| CI en GitHub | ✅ | corre en cada PR y al mergear en `main`; Dependabot configurado (T-010), sin confirmar que ya corra: al ser un fork puede hacer falta habilitarlo en Settings → Advanced Security |
| Uso en local | 🔴 | la home se rompe con una propiedad publicada (T-012) |
| Seguridad y datos | 🔴 | T-017 (pérdida de datos) y T-018 (imágenes ajenas y datos sensibles) |
| Dependencias | 🟠 | npm: 13 avisos (3 críticos, 3 altos) que piden versiones mayores (T-024); 1 alto llega al navegador, por React Router 6. Spring Boot 3.2.0 (T-025) |
| Pruebas de punta a punta | no hay | T-013 |
| Opción A del README | 🟡 | los tres contenedores levantan y el login demo funciona, agregando el certificado del proxy de la nube en una copia; sin ese agregado, la nube no puede construir las imágenes |
| Opción B (`dev.sh`) | ✅ | probada desde una copia limpia el 2026-12-22 |

Detalle y evidencia: [auditoría de cierre](audits/2026-12-22-closeout.md).

## Decisiones del dueño (2026-12-22)

| Decisión | Dónde se hace |
|---|---|
| El deploy viejo queda apagado; el dueño informó que ya lo está | T-015, cerrada |
| Renombrar `development` a `main` | T-031 |
| Los agentes mergean con revisión independiente aprobada y checks en verde | [CONTRIBUTING](../CONTRIBUTING.md) §5 |
| Ocultar las reservas simuladas en `v0.1.0`; las reales quedan como mejora futura | T-028 |
| Licencia MIT; el equipo la aceptó | T-028 |
| Un ADMIN se crea solo con un script local, nunca por la API | T-026 |

## Pendiente del dueño

[T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks. No frena la cola, pero sí `v0.1.0`.

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
