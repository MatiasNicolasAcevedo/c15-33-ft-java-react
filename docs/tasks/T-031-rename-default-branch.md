# T-031 · Renombrar la rama principal a main
- Estado: Hecha (PR #17 mergeado; el dueño cambió el nombre el 2026-12-23) · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-b11btp` (asignada por la nube, en lugar de `chore/T-031-rename-default-branch`) · Depende de: merge de los PR #15 y #16
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Decisión del dueño (2026-12-22): la rama principal pasa a llamarse `main`. Se hace con #15 y #16 mergeados y antes de abrir otros PR, para no mover la base de trabajo en curso.

## Objetivo
`main` es la rama por defecto, con CI al mergear y sin instrucciones que manden a `development`.

## Alcance
- Incluye: confirmar que no quedan PR abiertos contra `development`; renombrar en GitHub (Settings → General → Default branch, o `POST /repos/{owner}/{repo}/branches/development/rename`), nunca creando `main` con un push; en el PR, actualizar `ci.yml`, badge del README, `CONTRIBUTING.md`, `AGENTS.md`, `docs/agents/`, SETUP, STATUS, T-014 y las tareas sin empezar.
- **No incluye:** reescribir historia, tareas cerradas ni auditorías; protección de la rama (T-014).

## Leer antes
- `.github/workflows/ci.yml`
- `.claude/settings.json` → pushes denegados
- `docs/tasks/T-014-branch-protection.md`

## Tests
- No aplica a código. `git grep -n development` solo devuelve historia y usos que no son la rama.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 118 tests del back y 6 del front, lint, build y umbral JaCoCo en verde; v8 1,65 %, igual que antes
- [x] `gh api repos/{owner}/{repo} --jq .default_branch` devuelve `main` y `development` ya no existe en el remoto. Evidencia: 2026-12-23, `main` en 26008df; `git ls-remote --heads origin development` no devuelve nada
- [x] Al mergear el PR, la CI corre sobre `main`. Evidencia: [ejecución 51432865301](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/runs/51432865301), disparada por el cambio de nombre (evento `push`)

## Notas de implementación
- Hecho: sin PR abiertos antes de empezar; CI, badge, protocolos, SETUP, STATUS, BACKLOG y tareas sin empezar pasan a `main`.
- El proxy de la nube rechaza `POST /branches/development/rename` (403), así que el cambio de nombre lo hace el dueño en Settings → Default branch. No se crea `main` con un push.
- **Orden:** el PR #17 se mergeó en `development` antes del cambio de nombre, con acuerdo de su revisión, para no frenar los demás. Hasta el cambio, la CI corre en cada PR pero no al mergear.
- `.claude/settings.json` conserva la denegación de `git push origin development`, para que nadie vuelva a crear la rama vieja.
- Sumado a la tarea: regla de merge que autorizó el dueño (2026-12-22), cierre de T-010 y T-015, MIT confirmada (T-028) y dependencia de T-031 en T-018, T-019, T-020, T-023 y T-025.
- El dueño cambió el nombre el 2026-12-23. No había PR abiertos cuya base revisar.

## Resultado
- PR: [#17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17) · Qué cambió: la rama principal es `main` en CI y documentos · Pendientes → ninguno
