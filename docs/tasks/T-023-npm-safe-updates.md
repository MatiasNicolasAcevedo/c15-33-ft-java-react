# T-023 · Actualizar las dependencias del front sin cambios mayores
- Estado: Lista · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 2
- Rama: `chore/T-023-npm-safe-updates` · Depende de: T-010, T-031
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), D-1. `npm audit`: 31 vulnerabilidades (4 críticas, 16 altas). Simulado sin modificar el repo: `npm audit fix` baja a 14 (3 críticas, 3 altas). Las críticas que quedan son de herramientas de test; las altas son de React Router 6 y necesitan la versión 7 (T-024).

## Objetivo
Aplicar todo lo que se corrige sin cambios mayores.

## Alcance
- Incluye: `npm audit fix` sin `--force`, regenerando el lockfile.
- **No incluye:** `--force`, versiones mayores, cambios de código de la app.

## Leer antes
- `frontend/airbnb_clone/package.json`
- `docs/TESTING.md` → Infra del front (versiones fijadas)

## Tests
- Los 6 tests existentes, lint y build; comprobar a mano home, login y alta.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `npm audit` antes y después anotado en el PR, sin altas ni críticas que se arreglen sin `--force`
- [ ] `npm ci` desde un clon limpio funciona

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
