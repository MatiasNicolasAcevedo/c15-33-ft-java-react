# Estado del proyecto

_Actualizado: 2026-12-23 · T-027_

## Próximo paso exacto

1. 👤 [T-031](tasks/T-031-rename-default-branch.md): cambiar el nombre de `development` a `main` en GitHub → Settings → Default branch. El [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17) ya está mergeado y los documentos ya dicen `main`; hasta ese cambio, la rama principal real sigue siendo `development`.
2. 🧠 Seguir con la primera tarea de la [cola](BACKLOG.md) sin PR abierto.

Para arrancar una sesión nueva: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` con la primera tarea disponible de `docs/BACKLOG.md`».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-23, con Docker 29: 300 tests del back (92,51 % de líneas, umbral 40 %; desde T-025 el código que genera Lombok no se cuenta) y 149 del front (92,22 %, umbral 1 %), lint y build |
| CI en GitHub | 🟡 | corre en cada PR; al mergear, recién cuando la rama se llame `main` (T-031); Dependabot configurado (T-010), sin confirmar que ya corra: al ser un fork puede hacer falta habilitarlo en Settings → Advanced Security |
| Uso en local | 🟡 | se puede publicar, ver, editar y borrar propiedades; «Borrar usuario» del panel de ADMIN borra a otro (Backlog, De T-026) |
| Accesibilidad | ✅ | T-027: axe (WCAG 2 A y AA) sin fallas críticas ni serias en las pantallas principales a 375 y 1280 px; sin probar con un lector de pantalla real |
| Seguridad y datos | 🟡 | sin fallas graves abiertas de la auditoría; falta limitar los intentos de login (Backlog, antes de una demo pública) |
| Dependencias | 🟠 | npm: 13 avisos (3 críticos, 3 altos) que piden versiones mayores (T-024); 1 alto llega al navegador, por React Router 6. Back en Spring Boot 3.2.12 y Tomcat 10.1.63, sin soporte OSS: pasar a 3.5 sigue en Backlog |
| Pruebas de punta a punta | ✅ | `./scripts/e2e.sh`: 5 recorridos y axe en 6 pantallas, en 1280 y 375 px, también en cada PR (T-013) |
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
| Un ADMIN se crea solo con un script local, nunca por la API | T-026: `scripts/create-admin.sh` |

## Pendiente del dueño

Cambiar el nombre de la rama principal ([T-031](tasks/T-031-rename-default-branch.md)); es el paso 1 de arriba.

[T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks, incluido `e2e`. No frena la cola, pero sí `v0.1.0`.

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
