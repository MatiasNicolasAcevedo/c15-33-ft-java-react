# T-055 · Descargar los diálogos y el menú al abrirlos
- Estado: Hecha · Prioridad: P3 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog
- Rama: `claude/project-thread-qts945`, la que asigna el entorno (desde `main` actualizado) · Depende de: T-049 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Después de T-049, la portada seguía descargando los diálogos y el menú con sus librerías, aunque nadie los abriera. Quedaban además tres detalles anotados en las revisiones de T-047 y T-049.

## Objetivo
La portada descarga solo lo que muestra, y una descarga que falla se puede repetir sin recargar la página.

## Alcance
- Incluye: ingreso, registro, filtros y menú de la cuenta aparte; reintentar una pantalla que no llegó; «0.999» en el filtro de precio; fechas ocupadas de una propiedad inactiva con la sesión de su dueño.
- **No incluye:** el back, cambiar de librería de componentes ni los diálogos que ya viajan con su pantalla.

## Tests
- Primero los que fallan, en su propio commit.
- Las descargas demoradas o cortadas se comprueban en un navegador.

## Criterios de aceptación
- [x] La portada no descarga los diálogos ni el menú hasta abrirlos, y la mejora está medida. Evidencia: tabla de abajo y `loading.spec.ts`
- [x] El primer clic abre el diálogo o el menú; el foco vuelve al botón al cerrarlo. Evidencia: `loading.spec.ts`, `NavBar.test.jsx`
- [x] Si un diálogo o el menú no llega, hay un aviso, y el mismo botón lo pide otra vez, también si solo faltó un archivo compartido. Evidencia: `OnDemandDialog.test.jsx`, `loading.spec.ts`
- [x] Si una pantalla no llega, «Reintentar» o volver a abrirla la descarga sin recargar la página. Evidencia: `LateScreen.test.jsx`, `loading.spec.ts`
- [x] «0.999» y «0,999» filtran por 0.999, y «1.500» sigue siendo 1500. Evidencia: `FilteredFilters.test.jsx`
- [x] Las fechas ocupadas se piden con la sesión, y un token vencido no impide verlas. Evidencia: `ReservationCard.test.jsx`
- [x] La demo online funciona con su ruta base. Evidencia: `npm run test:demo`, 12 de 12, y `check-demo-build.sh`
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-24, 460 tests del back (95,91 % de líneas) y 437 del front (95,44 %; antes, 95,38 %)
- [x] Probado en el navegador a 375 y 1280 px. Evidencia: 68 pruebas de punta a punta contra el build servido por nginx, con el navegador que usa GitHub (Chrome 153), y capturas en los archivos del proyecto (`etapa4/T-055/`)

## Notas de implementación
| JavaScript de la portada (`npm run build`) | Sin comprimir | gzip |
|---|---|---|
| Antes | 955,44 kB | 267,40 kB |
| Ahora | 669,53 kB (−30 %) | 173,40 kB (−35 %) |

- El primer diálogo o el menú que se abre descarga unos 85 a 90 kB comprimidos, casi todo librerías compartidas; los siguientes, unos pocos.
- Separar los archivos solo sacaba 4 kB: `src/materialTailwind.js` seguía entero en la carga inicial. `vite.config.js` lo marca sin efectos propios, y así cada componente va con quien lo usa.
- El botón «Menu» se reemplaza por el de Material Tailwind cuando llega su código: ese recibe el foco y repite el clic. Con el teclado, el foco va a la primera opción, como antes.
- React Router guarda para siempre el resultado de `lazy`, también si falla. Por eso `screen` no deja que falle: entrega `LateScreen`, que vuelve a pedir la pantalla. El encabezado queda a la vista.
- Chrome 153 recuerda un módulo que no llegó y no lo vuelve a pedir hasta recargar; Chrome 159, el de la nube, sí. Lo encontró el job `e2e`. Cambiar la dirección del archivo no alcanza si lo que faltó es una librería compartida. Por eso, en el build, `retry.vite.js` baja con `fetch` todos los archivos que hacen falta antes de cada `import()`; reemplaza a la precarga de Vite, que deja el mismo rastro. Con `dev.sh` no actúa.
- Si al llegar el diálogo o el menú la persona ya enfocó otra cosa o cambió de pantalla, queda descargado y cerrado. Lo pidió la revisión.
- «Recargar» se mantiene: después de publicar una versión nueva, los archivos de la anterior ya no existen. Firefox y Safari no se probaron.
- Contra el código anterior fallaban 5 tests del front y 4 de los 7 recorridos de `loading.spec.ts`. Uno de esos 5 esperaba mal el texto de un precio ínfimo y se corrigió.

## Resultado
- PR: [PR #61](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/61) · Qué cambió: carga inicial un 35 % más chica, reintentos sin recargar y dos detalles corregidos · Pendientes → test del menú al cambiar de pantalla, en el Backlog
