# T-023 · Actualizar las dependencias del front sin cambios mayores
- Estado: En revisión · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 2
- Rama: `claude/project-thread-jhmgg0` (asignada por el entorno) · Depende de: T-010, T-031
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, `--server` y `--client` por separado sobre una copia limpia: 118 tests del back y 6 del front, lint, build y umbral JaCoCo en verde; v8 1,65 %, igual que antes
- [x] `npm audit` antes y después anotado en el PR, sin altas ni críticas que se arreglen sin `--force`. Evidencia: de 31 (4 críticas, 16 altas, 11 moderadas) a 13 (3, 3 y 7); con `--omit=dev`, de 4 (3 altas, 1 moderada) a 2 (1 y 1). `npm` marca las 13 como cambio mayor
- [x] `npm ci` desde un clon limpio funciona. Evidencia: `git clone` nuevo + `verify.sh --client`, que instala con `npm ci`

## Notas de implementación
- Hecho: `npm audit fix` sin `--force`, repetido hasta que no cambió nada (la primera pasada dejaba 14 avisos; la segunda, 13). Solo cambia `package-lock.json`; ningún paquete sube de versión mayor.
- Versiones directas: Vite 5.0.2 → 5.4.21, `react-router-dom` 6.20.1 → 6.30.6, PostCSS 8.4.31 → 8.5.35, `@vitejs/plugin-react-swc` 3.5.0 → 3.11.0. React, Tailwind, Vitest, jsdom y ESLint no cambian.
- Manual: Chromium a 375 y 1280 px, con `npm run dev` y con el build, contra la API real: login, alta con foto (201), home con las fotos, detalle (solo a 1280) y recarga con la sesión abierta, sin errores de página. Se probó en una copia local que suma los PR #17 a #23, porque sin #21 la home se rompe con una propiedad (T-012). En esa copia también pasan lint, build y los 40 tests del front.
- React Router 6.30 agrega avisos en consola sobre cambios de la versión 7 (`v7_startTransition`, `v7_relativeSplatPath`): son informativos y corresponden a T-024.
- Al incorporar los PR #18 a #23, `Forms.test.jsx` (T-020) fallaba por tiempos con la CPU ocupada. Se adelantaron de T-029 las esperas más largas de `src/test/setup.js` y `vite.config.js`; las comprobaciones no cambian.
- Críticas que quedan: `vite`, `vitest` y `tinypool`, todas de desarrollo. La de Vite no está en el alcance de T-024: quedó en Backlog.
- Pendiente: revisión independiente y merge después de #23, repitiendo los tests.

## Resultado
- PR: [#24](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/24) · Qué cambió: lockfile con los parches sin cambios mayores · Pendientes → T-024 y Backlog (Vite)
