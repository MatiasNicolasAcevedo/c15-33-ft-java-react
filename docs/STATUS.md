# Estado del proyecto

_Actualizado: 2026-12-22 · auditoría de cierre_

## Próximo paso exacto

1. 👤 Mergear [PR #15](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/15) (T-010, CI) cuando su segunda revisión quede aprobada.
2. 👤 Mergear [PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16) (auditoría de cierre), apilado sobre #15, con su revisión aprobada.
3. 🧠 Empezar [T-017](tasks/T-017-property-delete-cascade.md): borrar una propiedad hoy elimina la cuenta del dueño.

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

## Decisiones pendientes del dueño

| # | Decisión | Recomendación | Frena |
|---|---|---|---|
| 1 | ¿Sigue activo el deploy viejo (Vercel y back)? | Apagarlo: la clave que firmaba las sesiones está en el historial público | T-015 y `v0.1.0` |
| 2 | ¿Renombrar `development` a `main`? | Sí, junto con T-014; GitHub redirige los PR abiertos y un PR chico actualiza CI, scripts y docs | nada |
| 3 | ¿Qué hacer con las reservas simuladas? | Ocultarlas en `v0.1.0` y dejarlas como mejora futura | T-028 |
| 4 | ¿Qué licencia? | MIT, con el acuerdo de las otras cinco personas del equipo; si no responden, dejarlo sin licencia | T-028 |
| 5 | ¿Cómo se crea un ADMIN? | Solo por base o script local, nunca por la API | T-026 |

**Sin confirmar:** si al fork le faltan commits del original. El comando para comprobarlo está en la auditoría.
