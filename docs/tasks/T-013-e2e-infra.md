# T-013 · Montar la infraestructura E2E con Playwright
- Estado: Hecha (PR #29 mergeado) · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera
- Fase: P0 Estabilizar
- Rama: `claude/project-thread-gx5uex` (asignada por la nube, en lugar de `test/T-013-e2e-infra`) · Depende de: T-010, T-011, T-012, T-020, T-021, T-029 · Spec/ADR: —
- Revisa: 🧠 modelo de frontera (sesión nueva) + 👤

## Por qué
No hay ninguna prueba de punta a punta; los flujos críticos 1, 3 y 5 (login, alta de propiedad, home/detalle) solo se verificaron a mano.

## Objetivo
`./scripts/e2e.sh` levanta `docker compose --profile app`, crea el usuario demo y corre 3 smoke tests en desktop (1280) y mobile (375), con screenshots y traces en fallos; un job `e2e` en CI.

## Alcance
- Incluye: carpeta `e2e/` en la raíz con su `package.json` y `playwright.config.ts` (`baseURL` http://localhost:8081), `scripts/e2e.sh`, job en `ci.yml` (artefactos del report), `docs/TESTING.md` y `AGENTS.md`.
- **No incluye:** tests de cada pantalla, visual regression.

## Tests
- Home carga y muestra al menos una propiedad (sembrada por API en `globalSetup`).
- Login con el usuario demo → el navbar muestra la sesión.
- OWNER crea una propiedad con imagen → aparece en "mis propiedades".

## Criterios de aceptación
- [x] `./scripts/e2e.sh` pasa desde un clon limpio y deja el report en `e2e/playwright-report/`. Evidencia: job `e2e`, que parte de un checkout limpio ([corrida](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/runs/51252526361))
- [x] `npx playwright test tests/home.spec.ts` corre un solo spec (desde `e2e/`). Evidencia: con la app levantada por `--keep` corre solo el archivo pedido
- [x] Job `e2e` verde en el PR. Evidencia: la misma corrida, sobre `68e780b`
- [x] README y TESTING actualizados

## Notas de implementación
- Actualización 2026-12-22: sumar borrado de propiedad con el dueño intacto (T-017), detalle por URL (T-021) y sesión tras recargar (T-020). El orden de la cola está en BACKLOG.
- Al agregar el job e2e, avisar al dueño para actualizar los checks requeridos de T-014 si su protección ya está activa; no exigir un check antes de que exista.
- 5 recorridos por ancho: los 3 pedidos más detalle por enlace, enlace inexistente, sesión al recargar y borrado con el dueño y su otra propiedad intactos.
- Proyecto de compose propio (`clonair-e2e`, DB en 3307): el script puede borrar sus datos sin tocar los de desarrollo.
- En la nube, `docker build` no conoce el certificado del proxy: `e2e.sh` se corrió completo en una copia descartable con el certificado y el proxy agregados (10 de 10), y la suite también contra `dev.sh` (10 de 10). Repetida 3 veces: 30 de 30.
- Playwright 1.63.0 y no la última: es la que trae el navegador de la nube.
- Las listas de baños, camas y dormitorios no tienen nombre accesible y se eligen por posición; el menú repite `role="menuitem"` en el enlace y en su botón. Ambas cosas son de T-027.

## Resultado
- PR: [PR #29](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/29) · Qué cambió: `scripts/e2e.sh`, carpeta `e2e/` y job `e2e` en cada PR · Pendientes → exigir el check `e2e` (T-014)
