# T-024 · Actualizar React Router y Vitest a versiones sin fallas conocidas
- Estado: Hecha (PR #34 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-rbl4zm` (asignada por la nube, en lugar de `chore/T-024-major-frontend-updates`) · Depende de: T-023, T-013
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), D-1. Lo que `npm audit fix` no resuelve: React Router 6 llega al navegador (3 altas, con redirecciones abiertas) y Vitest/tinypool afecta solo al entorno de desarrollo (3 críticas).

## Objetivo
`npm audit --omit=dev` sin altas ni críticas, y las de desarrollo resueltas o justificadas.

## Alcance
- Incluye: React Router 7 en modo compatible y Vitest, coverage y jsdom a su versión vigente, en commits separados.
- **No incluye:** React 19, Tailwind 4, ESLint 9 y TypeScript (Backlog).

## Leer antes
- `frontend/airbnb_clone/src/routes/Routes.jsx`
- Guías oficiales de migración de React Router 7 y Vitest (versión vigente al implementar)

## Tests
- Toda la suite y los E2E de T-013 sin debilitar aserciones.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja — 300 tests del back y 124 del front; con el mismo método de medición, 73,43 % → 74,56 % (ver Notas)
- [x] `npm audit --omit=dev` → 0 altas y 0 críticas — 0 avisos, también con las de desarrollo
- [x] Umbral de cobertura sin bajar — sigue en 1 %

## Notas de implementación
- Versiones: `react-router-dom` 6.30.6 → 7.18.8, Vite 5.4.21 → 6.4.6, Vitest y coverage 3.2.7 → 5.1.2, jsdom 26.1.0 → 31.2.0. Un commit cada una; no hizo falta cambiar código, tests ni configuración.
- Vite entra en esta tarea porque Vitest 5 pide 6.4 o posterior, y resuelve el aviso crítico que T-023 había dejado en Backlog. Vite 8 sigue en Backlog.
- React Router 7 y no 8: la 8 quita `react-router-dom` y pide React 19.
- Cobertura: desde Vitest 4, v8 cuenta sentencias y no líneas de texto. El código previo (0e555bd) da 84,73 % con Vitest 3 y 73,43 % con Vitest 3 y `--coverage.experimentalAstAwareRemapping`, el método que ahora es el único. La diferencia con el 74,56 % actual viene de que Vitest 5 cuenta las reexportaciones de los `index.js`: ni mejora ni baja real.
- jsdom 31.3.0 rompe con Vitest 5.1.2 el envío de archivos en `FormData` y falla un test de `PropertiesUpdateForm`; de 30.1.1 a 31.2.0 pasa.
- Los 124 tests pasan con Node 22.24 y 24.24. E2E contra `dev.sh`: 10 de 10.

## Resultado
- PR: [PR #34](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/34) · Qué cambió: dependencias del front sin avisos de `npm audit` · Pendientes → jsdom 31.3 (Backlog)
