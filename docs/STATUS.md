# Estado del proyecto

_Actualizado: 2026-12-22 · auditoría de cierre_

## Próximo paso exacto

1. 👤 Mergear [PR #15](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/15) (T-010, CI).
2. 🧠 Pasar [PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16) (auditoría de cierre) a `development`; 👤 mergearlo.
3. 🧠 [T-031](tasks/T-031-rename-default-branch.md): renombrar la rama principal a `main`.
4. 🧠 [T-017](tasks/T-017-property-delete-cascade.md): borrar una propiedad hoy elimina la cuenta del dueño.

Para arrancar una sesión nueva: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` con la primera tarea disponible de `docs/BACKLOG.md`».

## Salud

| Qué | Estado | Detalle |
|---|---|---|
| `verify.sh` | ✅ | 2026-12-22, con Docker 29: 118 tests del back (82,54 % de líneas, umbral 40 %) y 6 del front (1,65 %, umbral 1 %), lint y build |
| CI en GitHub | 🟡 en el PR #15 | se activa en la rama principal al mergearlo |
| Uso en local | 🔴 | la home se rompe con una propiedad publicada (T-012) |
| Seguridad y datos | 🔴 | T-017 (pérdida de datos) y T-018 (imágenes ajenas y datos sensibles) |
| Dependencias | 🟠 | npm: 31 avisos (4 críticos, 16 altos), 3 altos llegan al navegador; Spring Boot 3.2.0 |
| Pruebas de punta a punta | no hay | T-013 |
| Opción A del README | 🟡 | los tres contenedores levantan y el login demo funciona, agregando el certificado del proxy de la nube en una copia; sin ese agregado, la nube no puede construir las imágenes |
| Opción B (`dev.sh`) | ✅ | probada desde una copia limpia el 2026-12-22 |

Detalle y evidencia: [auditoría de cierre](audits/2026-12-22-closeout.md).

## Decisiones del dueño (2026-12-22)

| Decisión | Dónde se hace |
|---|---|
| Apagar el deploy viejo, si sigue activo | T-015 |
| Renombrar `development` a `main` | T-031, apenas estén mergeados #15 y #16 |
| Ocultar las reservas simuladas en `v0.1.0`; las reales quedan como mejora futura | T-028 |
| Licencia MIT, con el acuerdo de las otras cinco personas del equipo | T-028 |
| Un ADMIN se crea solo con un script local, nunca por la API | T-026 |

## Pendiente del dueño

| Qué falta | Frena |
|---|---|
| Confirmar si el deploy viejo sigue activo y apagarlo: la clave que firmaba las sesiones está en el historial público | T-015 y `v0.1.0` |
| Confirmar que las otras cinco personas aceptan MIT; si no responden, queda sin licencia | solo la licencia de T-028 |

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
