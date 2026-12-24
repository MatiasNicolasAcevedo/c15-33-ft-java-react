# T-058 · Preparar la demo para publicarla desde otro repositorio
- Estado: Hecha (PR #64 mergeado) · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/t-058-demo-repo-179814427419746` (desde `main` actualizado) · Depende de: T-044 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
GitHub no deja activar Pages en este repositorio: «Pages on this forked repository is disabled due to a policy enforced by the owner of the parent repository» (captura del dueño, 2026-12-24). El job `publish` de T-044 fallaba en cada merge a `main`. Separar el fork borraría los PR.

## Objetivo
La demo se puede publicar desde un repositorio aparte sin tocar el código, y la CI de `main` vuelve a verde.

## Alcance
- Incluye: dirección base configurable con `DEMO_BASE`, quitar `publish` de `demo.yml`, dejar listo el workflow del otro repositorio en [`docs/demo-repo/`](../demo-repo/README.md) y corregir los docs que pedían activar Pages acá.
- **No incluye:** crear el repositorio (lo decide el dueño) ni enlazar la demo.

## Tests
- `npm run test:demo` con la base por defecto y con `DEMO_BASE=/clonair-demo/`: prueba portada, fotos, recarga y rutas bajo cada una.

## Criterios de aceptación
- [x] La demo funciona bajo dos bases distintas sin cambiar código. Evidencia: 12 pruebas en verde con `/demo/` y 12 con `/clonair-demo/`
- [x] `demo.yml` construye y prueba, y no publica
- [x] El workflow del otro repositorio es válido. Evidencia: `actionlint` sin avisos; sus pasos de construcción y prueba, corridos en la nube. Publicó en su [primera corrida](https://github.com/MatiasNicolasAcevedo/clonair-demo/actions/runs/51672705719)
- [x] `./scripts/verify.sh` pasa y la cobertura no baja

## Notas de implementación
- La base por defecto es `/demo/` y no `/clonair-demo/`: `check-demo-build.sh` busca ese texto para saber si los datos guardados siguen en la demo, y con esa base lo encontraría siempre.
- **Dos tests del front fallaban a veces** (`LateScreen.test.jsx` y `Routes.test.jsx`): comprobaban el título de la pestaña antes de que cambiara. Ahora lo esperan con `waitFor`.
- `DEMO_BASE` se lee del entorno al construir, no de `.env`: por eso no está en `.env.example` ni en `docker-compose.yml`.

## Resultado
- `verify.sh` en verde: 465 tests del back y 445 del front.
- PR: [PR #64](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/64) · El dueño creó `clonair-demo` el 2026-12-24 y la demo quedó [publicada](https://matiasnicolasacevedo.github.io/clonair-demo/) con su [PR #1](https://github.com/MatiasNicolasAcevedo/clonair-demo/pull/1) · Pendientes → ninguno
