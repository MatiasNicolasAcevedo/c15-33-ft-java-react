# T-024 · Actualizar React Router y Vitest a versiones sin fallas conocidas
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `chore/T-024-major-frontend-updates` · Depende de: T-023, T-013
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `npm audit --omit=dev` → 0 altas y 0 críticas
- [ ] Umbral de cobertura sin bajar

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
