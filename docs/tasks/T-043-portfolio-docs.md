# T-043 · Presentar el proyecto en el README
- Estado: En revisión · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `docs/T-043-portfolio-docs` (desde `main` actualizado) · Depende de: T-035 a T-042 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
El README es completo para quien instala, pero quien evalúa un portfolio mira unos segundos: hoy encuentra la explicación técnica antes que lo que el proyecto demuestra, y las capturas quedan al final. Además, van a quedar viejas con esta iteración.

## Objetivo
En la primera pantalla se entiende qué es, qué demuestra y cómo se ve; lo simulado está declarado.

## Alcance
- Incluye: arriba: una frase, imagen o GIF corto del recorrido reservar (hasta 3 MB) y enlaces a demo (si existe), arquitectura y video.
- «Qué demuestra»: decisiones técnicas con enlace al código o al ADR (permisos por rol, reservas sin superposición, MySQL real en los tests, punta a punta en CI, accesibilidad), sin adjetivos.
- «Qué está simulado»: el pago y, si se hace, la demo online.
- Quién hizo qué: el trabajo del equipo en 2023 y la retoma de 2026, con el uso de agentes dicho con claridad.
- Capturas nuevas a 1280 y 375 px; instalación detallada debajo, sin perder pasos.
- `CHANGELOG.md` y notas de `v0.2.0`, sin crear el tag.
- **No incluye:** publicar la versión ni traducir toda la documentación.

## Leer antes
- `README.md`, `CHANGELOG.md`, `docs/images/`, `docs/ROADMAP.md`

## Archivos previstos
- modificar: los anteriores, `docs/ARCHITECTURE.md` si quedó algo viejo · crear: `docs/releases/v0.2.0.md`

## Tests
- No hay tests nuevos; se comprueban los enlaces y los pasos.

## Criterios de aceptación
- [x] Los pasos de la opción B funcionan desde un clon limpio. Evidencia: clon de `main` (b7e505a) en la nube, los ocho pasos; `verify.sh` con 409 tests del back
- [x] Todos los enlaces relativos del README existen. Evidencia: comprobados con un script, incluidas las anclas a títulos
- [x] Cada afirmación de «Qué demuestra» enlaza a su evidencia
- [x] `./scripts/verify.sh` pasa

## Notas de implementación  _(las completa quien implementa)_
- Rama real: `claude/project-thread-je1bn0`, la que asigna el entorno.
- El recorrido es un GIF de cinco pantallas (0,34 MB) y no un WebP animado: GitHub deja pausar los GIF. Las capturas salen de la app actual, a 1280 y 375 px, con los datos de `seed-demo.sh`.
- Se quitó la insignia «versión 0.1.0»: todavía no hay tag.
- La instalación no cambió, salvo la cantidad de tests esperada (409), que había quedado vieja.
- El README todavía no enlaza la demo, porque falta activar GitHub Pages (T-044). El enlace va en un PR chico cuando abra; hasta entonces la tarea queda abierta.
- En el CHANGELOG había dos secciones «Corregido» en la misma versión: quedó una.
- **`client` en rojo, también en `main`** desde T-042: fallaba `AdminPanel.test.jsx:210` (`toHaveFocus`), a veces. El test confirmaba el borrado antes de que el diálogo tomara su foco inicial, que llega con `requestAnimationFrame`; el diálogo le sacaba el foco al aviso y, al cerrarse, se perdía. Con ese cuadro demorado 60 ms fallan siempre cuatro tests (panel, propiedades y viajes); con `findFocusedDialog` pasan. La app no cambia: una persona no llega a confirmar en un cuadro.
- **`demo` en rojo:** una falla del código, no del test (T-041). Al pasar de una pantalla con la barra de ambientes a otra sin ella, el aviso de tamaño podía llegar con la barra ya quitada: `Cannot destructure property 'scrollLeft' of 'bar.current' as it is null`. No se veía en pantalla. Test que la reproduce en `NavBar.test.jsx`; el recorrido de la demo que fallaba 2 de 24 veces pasa 60 de 60.
- `verify.sh` ahora nombra los tests del front que fallan: el log de la CI no lo decía.

## Resultado  _(al cerrar)_
- PR: [PR #50](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/50)
- `verify.sh` en verde, con T-044 incorporada: 409 tests del back y 365 del front, lint y build.
