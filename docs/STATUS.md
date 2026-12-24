# Estado del proyecto

_Actualizado: 2026-12-24 · T-035 a T-042 y T-044 a T-057 hechas; T-043 y T-058 en revisión_

## Próximo paso exacto

1. 👤 [T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks.
2. Publicar `v0.1.0` sobre el commit que indican sus notas, no sobre la punta de `main`: el dueño, o un agente si se lo pide. Pasos y notas en [`releases/v0.1.0.md`](releases/v0.1.0.md).
3. 🧠 Iteración 4, para dejar la app presentable en un portfolio: T-035 a T-042 y T-044 a T-047 hechas; T-043, la última, en revisión; le falta enlazar la demo en el README cuando esté publicada. Fuera de la iteración, [T-048](tasks/T-048-spring-boot-3-5.md), Spring Boot 3.5, [T-049](tasks/T-049-initial-load.md), carga inicial, [T-050](tasks/T-050-spring-boot-4.md), Spring Boot 4.2, [T-051](tasks/T-051-java-21.md), Java 21, [T-052](tasks/T-052-jjwt.md), jjwt 0.13, [T-053](tasks/T-053-rest-test-client.md), tests con `RestTestClient`, [T-054](tasks/T-054-remaining-500s.md), errores 500 del back, [T-055](tasks/T-055-on-demand-dialogs.md), diálogos y menú que se descargan al abrirlos, [T-056](tasks/T-056-photo-order.md), portada y orden de las fotos, y [T-057](tasks/T-057-firefox-webkit.md), Firefox y WebKit, hechas; [T-058](tasks/T-058-demo-repo.md), la demo lista para publicarse desde otro repositorio, en revisión. Notas de la versión en [`releases/v0.2.0.md`](releases/v0.2.0.md), sin tag.
4. 👤 Decidir si la demo online se publica desde un repositorio aparte: en este fork no se puede activar GitHub Pages ([pasos](demo-repo/README.md)).

Para arrancar una sesión nueva: «Leé `AGENTS.md` y `docs/STATUS.md`, y proponeme la próxima tarea del Backlog».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-24, con Docker 29: 465 tests del back (96,01 % de líneas, umbral 40 %; desde T-025 el código que genera Lombok no se cuenta) y 445 del front (95,58 %, umbral 1 %; desde Vitest 5 se mide distinto y no se compara con lo anterior, ver TESTING §3), lint y build |
| CI en GitHub | 🟡 | corre en cada PR y en `main`, en verde ([ejecución 51432865301](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/runs/51432865301)); falta exigirla para mergear (T-014). Dependabot configurado (T-010), sin confirmar que ya corra: al ser un fork puede hacer falta habilitarlo en Settings → Advanced Security |
| Uso en local | ✅ | se puede publicar, ver, editar (con fotos de a una, en el orden que se elija) y borrar propiedades; reservar y cancelar viajes, sin pagos (T-039); cada usuario edita su perfil; ADMIN puede borrar propiedades y usuarios desde el panel |
| Accesibilidad | ✅ | T-027: axe (WCAG 2 A y AA) sin fallas críticas ni serias en las pantallas principales a 375 y 1280 px; sin probar con un lector de pantalla real |
| Seguridad y datos | 🟡 | sin fallas graves abiertas de la auditoría; falta limitar los intentos de login (Backlog, antes de publicar el back; la demo online no lo incluye) |
| Dependencias | ✅ | npm: 0 avisos, también en desarrollo (T-024). Back en Java 21 (T-051), Spring Boot 4.2.1 y Tomcat 11.0.30 (T-050), con [soporte gratuito hasta el 2027-12-31](https://api.spring.io/projects/spring-boot/generations) |
| Pruebas de punta a punta | ✅ | `./scripts/e2e.sh`: 35 recorridos y axe en 13 pantallas, en 1280 y 375 px, también en cada PR (T-013). La demo online tiene los suyos: 6 recorridos en los dos anchos (T-044). Todo en Chromium, Firefox y WebKit (T-057); sin probar en un Safari ni un celular reales |
| Opción A del README | ✅ | 2026-12-23, desde un clon limpio: los tres contenedores levantan y pasan las pruebas de punta a punta. En la nube hace falta agregar el certificado y el proxy en una copia; GitHub construye las imágenes sin cambios |
| Opción B del README | ✅ | 2026-12-23, desde un clon limpio, paso a paso |

Detalle y evidencia: [auditoría de cierre](audits/2026-12-22-closeout.md).

## Decisiones del dueño (2026-12-22)

| Decisión | Dónde se hace |
|---|---|
| El deploy viejo queda apagado; el dueño informó que ya lo está | T-015, cerrada |
| Renombrar `development` a `main` | T-031, hecha |
| Los agentes mergean con revisión independiente aprobada y checks en verde | [CONTRIBUTING](../CONTRIBUTING.md) §5 |
| Ocultar las reservas simuladas en `v0.1.0`; las reales vuelven en la iteración 4 | T-028, hecha; T-038 y T-039 |
| Iteración 4: que quede atractivo, funcional y documentado; acepta partes simuladas (2026-12-23) | T-035 a T-044; reservas con fechas reales y pago simulado |
| Demo online en GitHub Pages, con la API simulada en el navegador (2026-12-23) | T-044 |
| Licencia MIT; el equipo la aceptó | T-028, hecha |
| Un ADMIN se crea solo con un script local, nunca por la API | T-026: `scripts/create-admin.sh` |

## Pendiente del dueño

[T-014](tasks/T-014-branch-protection.md): proteger `main` y exigir los checks, incluido `e2e`. No frena la cola, pero sí `v0.1.0`.

[T-058](tasks/T-058-demo-repo.md): decidir si se crea el repositorio `clonair-demo` para publicar la demo.

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
