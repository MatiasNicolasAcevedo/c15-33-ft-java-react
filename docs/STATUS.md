# Estado del proyecto

_Actualizado: 2026-12-23 · planificación de la iteración 4_

## Próximo paso exacto

1. 👤 [T-031](tasks/T-031-rename-default-branch.md): cambiar el nombre de `development` a `main` en GitHub → Settings → Default branch. El [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17) ya está mergeado y los documentos ya dicen `main`; hasta ese cambio, la rama principal real sigue siendo `development`.
2. 👤 [T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks.
3. Publicar `v0.1.0` con la CI en verde en `main`: el dueño, o un agente si se lo pide. Pasos y notas en [`releases/v0.1.0.md`](releases/v0.1.0.md).

4. 🧠 Iteración 4, para dejar la app presentable en un portfolio: T-035, T-036, T-037 y T-038 se pueden hacer en paralelo. Orden y dependencias en el [Backlog](BACKLOG.md). No se mergean antes de fijar el commit de `v0.1.0`.
5. 👤 Elegir dónde va la demo online ([T-044](tasks/T-044-online-demo.md)); la recomendación no tiene costo. No frena lo demás.

Para arrancar una sesión nueva: «Leé `AGENTS.md` y `docs/STATUS.md`, y proponeme la próxima tarea del Backlog».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-23, con Docker 29: 301 tests del back (92,50 % de líneas, umbral 40 %; desde T-025 el código que genera Lombok no se cuenta) y 171 del front (90,35 %, umbral 1 %; desde Vitest 5 se mide distinto y no se compara con lo anterior, ver TESTING §3), lint y build |
| CI en GitHub | 🟡 | corre en cada PR; al mergear, recién cuando la rama se llame `main` (T-031); Dependabot configurado (T-010), sin confirmar que ya corra: al ser un fork puede hacer falta habilitarlo en Settings → Advanced Security |
| Uso en local | ✅ | se puede publicar, ver, editar y borrar propiedades; no hay reservas ni edición de perfil (T-028 quitó las simuladas); ADMIN puede borrar propiedades y usuarios desde el panel |
| Accesibilidad | ✅ | T-027: axe (WCAG 2 A y AA) sin fallas críticas ni serias en las pantallas principales a 375 y 1280 px; sin probar con un lector de pantalla real |
| Seguridad y datos | 🟡 | sin fallas graves abiertas de la auditoría; falta limitar los intentos de login (Backlog, antes de una demo pública) |
| Dependencias | 🟠 | npm: 0 avisos, también en desarrollo (T-024). Back en Spring Boot 3.2.12 y Tomcat 10.1.63, sin soporte OSS: pasar a 3.5 sigue en Backlog |
| Pruebas de punta a punta | ✅ | `./scripts/e2e.sh`: 7 recorridos y axe en 6 pantallas, en 1280 y 375 px, también en cada PR (T-013) |
| Opción A del README | ✅ | 2026-12-23, desde un clon limpio: los tres contenedores levantan y pasan las pruebas de punta a punta. En la nube hace falta agregar el certificado y el proxy en una copia; GitHub construye las imágenes sin cambios |
| Opción B del README | ✅ | 2026-12-23, desde un clon limpio, paso a paso |

Detalle y evidencia: [auditoría de cierre](audits/2026-12-22-closeout.md).

## Decisiones del dueño (2026-12-22)

| Decisión | Dónde se hace |
|---|---|
| El deploy viejo queda apagado; el dueño informó que ya lo está | T-015, cerrada |
| Renombrar `development` a `main` | T-031, pendiente del dueño |
| Los agentes mergean con revisión independiente aprobada y checks en verde | [CONTRIBUTING](../CONTRIBUTING.md) §5 |
| Ocultar las reservas simuladas en `v0.1.0`; las reales vuelven en la iteración 4 | T-028, hecha; T-038 y T-039 |
| Iteración 4: que quede atractivo, funcional y documentado; acepta partes simuladas (2026-12-23) | T-035 a T-044; reservas con fechas reales y pago simulado |
| Licencia MIT; el equipo la aceptó | T-028, hecha |
| Un ADMIN se crea solo con un script local, nunca por la API | T-026: `scripts/create-admin.sh` |

## Pendiente del dueño

Cambiar el nombre de la rama principal ([T-031](tasks/T-031-rename-default-branch.md)); es el paso 1 de arriba.

[T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks, incluido `e2e`. No frena la cola, pero sí `v0.1.0`.

[T-044](tasks/T-044-online-demo.md): elegir dónde publicar la demo.

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
