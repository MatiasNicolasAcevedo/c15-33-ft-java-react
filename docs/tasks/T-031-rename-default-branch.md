# T-031 · Renombrar la rama principal a main
- Estado: Lista · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `chore/T-031-rename-default-branch` · Depende de: merge de los PR #15 y #16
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `gh api repos/{owner}/{repo} --jq .default_branch` devuelve `main` y `development` ya no existe en el remoto
- [ ] Al mergear el PR, la CI corre sobre `main`

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
