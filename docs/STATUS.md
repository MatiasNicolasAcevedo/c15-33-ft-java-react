# Estado del proyecto

_Actualizado: 2026-12-23 · T-017_

## Próximo paso exacto

1. 👤 [T-031](tasks/T-031-rename-default-branch.md): cambiar el nombre de `development` a `main` en GitHub → Settings → Default branch. El [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17) ya está mergeado y los documentos ya dicen `main`; hasta ese cambio, la rama principal real sigue siendo `development`.
2. 🧠 [T-017](tasks/T-017-property-delete-cascade.md): revisar y mergear el [PR #18](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/18).
3. 🧠 Después, mergear en orden: [#19](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/19) (T-018), [#20](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/20) (T-019), [#21](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/21) (T-012), [#22](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/22) (T-011), [#23](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/23) (T-020), [#24](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/24) (T-023), [#25](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/25) (T-025), [#26](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/26) (T-021), [#27](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/27) (T-022), [#28](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/28) (T-029).

Para arrancar una sesión nueva: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` con la primera tarea disponible de `docs/BACKLOG.md`».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-22, con Docker 29: 121 tests del back (88,25 % de líneas, umbral 40 %) y 6 del front (1,65 %, umbral 1 %), lint y build |
| CI en GitHub | 🟡 | corre en cada PR; al mergear, recién cuando la rama se llame `main` (T-031); Dependabot configurado (T-010), sin confirmar que ya corra: al ser un fork puede hacer falta habilitarlo en Settings → Advanced Security |
| Uso en local | 🔴 | la home se rompe con una propiedad publicada (T-012) |
| Seguridad y datos | 🔴 | imágenes ajenas y datos sensibles (T-018); mails y perfiles expuestos (T-019) |
| Dependencias | 🟠 | npm: 31 avisos (4 críticos, 16 altos), 3 altos llegan al navegador; Spring Boot 3.2.0 |
| Pruebas de punta a punta | no hay | T-013 |
| Opción A del README | 🟡 | los tres contenedores levantan y el login demo funciona, agregando el certificado del proxy de la nube en una copia; sin ese agregado, la nube no puede construir las imágenes |
| Opción B (`dev.sh`) | ✅ | probada desde una copia limpia el 2026-12-22 |

Detalle y evidencia: [auditoría de cierre](audits/2026-12-22-closeout.md).

## Decisiones del dueño (2026-12-22)

| Decisión | Dónde se hace |
|---|---|
| El deploy viejo queda apagado; el dueño informó que ya lo está | T-015, cerrada |
| Renombrar `development` a `main` | T-031, pendiente del dueño |
| Los agentes mergean con revisión independiente aprobada y checks en verde | [CONTRIBUTING](../CONTRIBUTING.md) §5 |
| Ocultar las reservas simuladas en `v0.1.0`; las reales quedan como mejora futura | T-028 |
| Licencia MIT; el equipo la aceptó | T-028 |
| Un ADMIN se crea solo con un script local, nunca por la API | T-026 |

## Pendiente del dueño

Cambiar el nombre de la rama principal ([T-031](tasks/T-031-rename-default-branch.md)); es el paso 1 de arriba.

[T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks. No frena la cola, pero sí `v0.1.0`.

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
