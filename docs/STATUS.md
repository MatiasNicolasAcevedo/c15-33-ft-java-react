# Estado del proyecto

_Actualizado: 2026-12-22 · T-029_

## Próximo paso exacto

1. 🧠 [T-031](tasks/T-031-rename-default-branch.md): revisar y mergear el [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17), que deja la CI y los documentos en `main`.
2. 🧠 [T-017](tasks/T-017-property-delete-cascade.md): revisar y mergear el [PR #18](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/18), después del #17.
3. 🧠 [T-018](tasks/T-018-image-ownership.md): revisar y mergear el [PR #19](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/19), después del #18.
4. 🧠 [T-019](tasks/T-019-public-data-exposure.md): revisar y mergear el [PR #20](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/20), después del #19.
5. 🧠 [T-012](tasks/T-012-image-contract.md): revisar y mergear el [PR #21](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/21), después del #20.
6. 🧠 [T-011](tasks/T-011-home-error-state.md): revisar y mergear el [PR #22](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/22), después del #21.
7. 🧠 [T-020](tasks/T-020-form-feedback-session.md): revisar y mergear el [PR #23](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/23), después del #22.
8. 🧠 [T-021](tasks/T-021-detail-and-my-properties.md): revisar y mergear el [PR #26](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/26), después del #23.
9. 🧠 [T-029](tasks/T-029-owner-delete-property.md): revisar y mergear el [PR #28](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/28), después del #26.
10. 🧠 Seguir con la primera tarea de la [cola](BACKLOG.md) sin PR abierto.

Para arrancar una sesión nueva: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` con la primera tarea disponible de `docs/BACKLOG.md`».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-22, con Docker 29: 158 tests del back (92,39 % de líneas, umbral 40 %) y 66 del front (67,91 %, umbral 1 %), lint y build |
| CI en GitHub | ✅ | corre en cada PR y al mergear en `main`; Dependabot configurado (T-010), sin confirmar que ya corra: al ser un fork puede hacer falta habilitarlo en Settings → Advanced Security |
| Uso en local | 🔴 | hasta mergear los PR #21 (T-012) y #22 (T-011), la home se rompe con una propiedad publicada o si la API falla |
| Seguridad y datos | 🔴 | hasta mergear los PR #18 (T-017, pérdida de datos), #19 (T-018, imágenes ajenas y datos sensibles) y #20 (T-019, mails y perfiles expuestos) |
| Dependencias | 🟠 | npm: 31 avisos (4 críticos, 16 altos), 3 altos llegan al navegador; Spring Boot 3.2.0 |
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
