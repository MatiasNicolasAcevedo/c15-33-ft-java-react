# Sesiones largas, retomas y cierre

Detalle que antes estaba en `AGENTS.md`. Leelo si la tarea se alarga, si retomás una o si quedan cambios sin commit.

## Gestión de contexto

**Una tarea = una sesión de trabajo; puede continuar en un chat nuevo si necesita recuperar contexto.** Compactar o cambiar de chat para retomar no cierra la tarea ni habilita otra. Conservá su rama y PR.

| Situación | Acción | Continuación |
|---|---|---|
| Misma tarea larga, sub-etapa cerrada, logs acumulados o señales de pérdida de contexto | Persistir el punto de retoma y compactar si la interfaz lo permite | Retomar **la misma T-NNN**, rama y PR |
| Contexto usado cerca de ~60 % en 🧠 o ~50 % en 🤖, si la interfaz muestra ese dato | Buscar el próximo corte seguro y persistir; son alertas orientativas del repo | Compactar o abrir un chat nuevo para **la misma tarea** |
| Lite, o cualquier interfaz sin compactación disponible | Persistir y abrir un chat nuevo con el mismo ejecutor | Usar el prompt de retoma de abajo |
| Tarea, revisión o auditoría terminada; o cambio de ejecutor | Cerrar con traspaso y abrir una sesión nueva | Seguir la próxima acción indicada en `STATUS.md` |
| Falta poco para terminar | Terminar y registrar el resultado | Sesión nueva para la siguiente acción; no compactar entre tareas |

**Antes de compactar o cambiar de chat:**
1. Completá "Notas de implementación" en la tarea: hecho, pendiente, decisiones, archivos modificados, pruebas/verify (resultado o no ejecutado), bloqueos y **próximo comando o acción concreta**. Anotá rama, PR (o pendiente) y último commit. En auditorías, usá el documento de la auditoría.
2. Actualizá `STATUS.md` con la acción **Retomar T-NNN**, el ejecutor y la rama/PR; mantené la tarea en curso. Hacé commit de los cambios propios que se puedan guardar sin secretos y push. Si el push falla, dejá escrito que solo existe el checkpoint local; no anuncies que está publicado.
3. Pedí conservar tarea, rama/PR, decisiones, estado de pruebas y próximo paso; descartar logs repetidos y contenido de archivos ya procesados.

**Cómo compactar:** depende del agente y su interfaz, no del modelo. En Codex CLI, usá `/compact`; en Air u otra interfaz, comprobá si ofrece esa acción. Si permite instrucciones para el resumen, usá: «Conservar: T-NNN, rama y PR, decisiones, archivos modificados, pruebas/verify, bloqueos y próximo paso. Descartar: logs repetidos y archivos ya procesados». Para Lite, el procedimiento del repo es **persistir + chat nuevo**, sin asumir comandos disponibles. Ver [SETUP](../SETUP.md) para la referencia de comandos.

**Prompt para continuar**, después de compactar o en el chat nuevo:
> Leé `AGENTS.md`, `docs/STATUS.md` y las Notas de implementación de `docs/tasks/T-NNN-slug.md`. Seguí `docs/agents/implementer.md` **retomando T-NNN** en la rama `<rama>` y el PR `<#N o pendiente>`. Verificá `git status` y el último commit; continuá desde el próximo paso registrado. No crees otra rama ni otro PR para esta retoma.

**Higiene:** salida acotada (`-q`, `| tail -n 60`, logs a archivo + `grep`); grep/glob y rangos de líneas; no abrir `package-lock.json`, `target/`, `node_modules/`, `dist/`, `.verify-logs/`, generados ni `docs/archive/`; respuestas cortas. No asumas un tamaño fijo de contexto para Lite ni inventes un porcentaje si la interfaz no lo muestra.

## Cierre y cambios sin commit (obligatorio)

- Al iniciar, inventariá `git status --short`: distinguí los cambios previos de los propios y comprobá su diff antes de incluirlos. No uses `git add .` ni `git add -A` para incorporar archivos sin revisar; agregá rutas explícitas.
- Antes de anunciar una implementación lista para revisión, hacer un traspaso o cambiar de tarea, guardá **todos los cambios propios**, incluida la documentación: tarea, `STATUS.md`, `BACKLOG.md`, protocolos y reglas del agente. Actualizá los documentos **antes del último commit**, hacé commit y push en la rama correspondiente, y volvé a comprobar `git status --short`. El cierre normal debe dejar el árbol limpio.
- Los cambios heredados no pasan automáticamente a la próxima tarea. Resolvé su destino antes del cambio de tarea: incorporalos solo si pertenecen al alcance o el dueño lo autorizó explícitamente; en otro caso, conservá los archivos y registrá rutas, motivo y acción pendiente en la tarea y `STATUS.md`. No los borres, descartes ni ocultes con stash para aparentar un cierre limpio.
- Comprobá que el commit local coincide con el publicado en la rama del PR; un commit local sin push no está publicado. Si falla commit/push o quedan archivos pendientes, informá el estado exacto y el próximo paso; no anuncies el cierre completo ni habilites la siguiente tarea. Las excepciones deben quedar explícitas y registradas, no solo mencionadas en el chat.
- En revisión, respetá la prohibición de commitear sin pedido del dueño: podés publicar un veredicto sobre un commit concreto, pero debés señalar cualquier pendiente local que impida el traspaso limpio. Si el dueño autoriza guardarlo, revisá el diff agregado y actualizá la evidencia del PR.
