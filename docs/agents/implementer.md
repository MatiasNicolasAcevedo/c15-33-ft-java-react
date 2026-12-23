# Protocolo · Implementador

Una tarea = una rama = un PR. Respuestas cortas; no pegues logs largos.

## 1. Orientarte
- Leé `AGENTS.md`, `docs/STATUS.md` y `docs/BACKLOG.md`. Mirá `git status --short`, `git log --oneline -10` y los PR abiertos.
- Si hay cambios previos sin commit o retomás una tarea: [`session.md`](session.md).

## 2. Elegir
1. PR tuyo con cambios pedidos → atendelo en su rama.
2. PR recién mergeado → actualizá el PR que estaba apilado encima (paso 7).
3. Si no, la primera tarea de la cola que no tenga PR y cuyas dependencias estén mergeadas **o en un PR abierto** (en ese caso, apilada). Las 👤 no se toman ni frenan.

## 3. Rama y base
- Independiente: desde `main` actualizado. Dependiente: desde la rama del PR del que depende, y ese PR como base.
- Línea de base: `./scripts/verify.sh`. Si falla por algo ajeno, avisá y resolvé eso primero.
```bash
git fetch origin && git switch -c <tipo>/T-NNN-slug origin/<base>
```
- Si el entorno asigna otra rama y rechaza este nombre, usá la asignada y anotá el nombre real en la tarea y en el PR.
- En la tarea, `Estado: En curso`; en `BACKLOG.md`, tocá **solo la línea de tu tarea** (evita conflictos entre PR en paralelo).

## 4. Contexto mínimo
La tarea y lo que dice "Leer antes". Nada de lockfiles, `target/`, `node_modules/`, `dist/` ni `docs/archive/`.

## 5. Implementar
- Respetá "No incluye".
- **Falla: primero el test que la reproduce**, en su propio commit; anotá en Notas la salida del test fallando.
- Entre pasos corré solo el test afectado; al final `./scripts/verify.sh` y, si tocaste el front, `npm run test:coverage`.
- Cambios visibles: probalos en el navegador a 375 y 1280 px.
- Variable nueva: `.example`, compose, `docs/SETUP.md` y README en el mismo PR.
- Commits atómicos `tipo(alcance): descripción` + `Refs: T-NNN`.

## 6. Cerrar
- Marcá cada criterio con su evidencia; completá Notas y Resultado. Si un criterio no se pudo comprobar, dejalo sin marcar y decí por qué.
- `BACKLOG.md`: tu línea a "En revisión". `STATUS.md`: salud y próximo paso.
- PR con el template: resultado **real** de `verify.sh` (tests, cobertura, lo que falló), riesgos y, si está apilado, `Depende de #N` y el orden de merge.
- Pedí la revisión en una sesión nueva con `reviewer.md`. No revises tu propio PR.

## 7. Merge y después
- Mergeá tu PR (squash) solo cuando una revisión independiente, en una sesión nueva, lo aprobó sobre su último commit y los checks están en verde. Si cambiaste algo después de la aprobación, pedí otra pasada. El «+ 👤» de "Revisa" en las tareas no hace falta para mergear.
- PR siguiente: cambiá su base a `main`, incorporá `main` con **merge** (nada de force push), resolvé conflictos y volvé a correr `verify.sh`.
- El squash puede repetir cambios ya integrados: comprobá que el diff del PR muestre solo lo propio.
- La tarea mergeada pasa a "Hecho" en el PR siguiente, junto con `STATUS.md`.

## 8. Cuando algo se traba
- Decisión del dueño → preguntá **una vez**, con opciones y tu recomendación, y anotala en STATUS. Seguí con la próxima tarea independiente.
- Dos intentos fallidos → anotá qué probaste en Notas, dejá la tarea en "Bloqueadas" con el motivo y seguí.
- Trabajo extra que descubras → una línea en "Backlog".

Límites duros: `AGENTS.md` §8. No edites los criterios de aceptación.
