# T-055 · Descargar los diálogos y el menú al abrirlos
- Estado: En revisión · Prioridad: P3 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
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
- [x] Si un diálogo o el menú no llega, hay un aviso, y el mismo botón lo pide otra vez. Evidencia: `OnDemandDialog.test.jsx`, `loading.spec.ts`
- [x] Si una pantalla no llega, «Reintentar» o volver a abrirla la descarga sin recargar la página. Evidencia: `LateScreen.test.jsx`, `loading.spec.ts`
- [x] «0.999» y «0,999» filtran por 0.999, y «1.500» sigue siendo 1500. Evidencia: `FilteredFilters.test.jsx`
- [x] Las fechas ocupadas se piden con la sesión, y un token vencido no impide verlas. Evidencia: `ReservationCard.test.jsx`
- [x] La demo online funciona con su ruta base. Evidencia: `npm run test:demo`, 12 de 12, y `check-demo-build.sh`
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-24, 460 tests del back (95,91 % de líneas) y 436 del front (95,41 %; antes, 95,38 %)
- [x] Probado en el navegador a 375 y 1280 px. Evidencia: 62 pruebas de punta a punta contra `dev.sh` y capturas en los archivos del proyecto (`etapa4/T-055/`)

## Notas de implementación
| JavaScript de la portada (`npm run build`) | Sin comprimir | gzip |
|---|---|---|
| Antes | 955,44 kB | 267,40 kB |
| Ahora | 668,38 kB (−30 %) | 173,55 kB (−35 %) |

- El primer diálogo o el menú que se abre descarga unos 85 a 90 kB comprimidos, casi todo librerías compartidas; los siguientes, unos pocos.
- Separar los archivos solo sacaba 4 kB: `src/materialTailwind.js` seguía entero en la carga inicial. `vite.config.js` lo marca sin efectos propios, y así cada componente va con quien lo usa.
- El botón «Menu» se reemplaza por el de Material Tailwind cuando llega su código: ese recibe el foco y repite el clic. Con el teclado, el foco va a la primera opción, como antes.
- React Router guarda para siempre el resultado de `lazy`, también si falla. Por eso `screen` no deja que falle: entrega `LateScreen`, que vuelve a pedir la pantalla. El encabezado queda a la vista.
- «Recargar» se mantiene: después de publicar una versión nueva, los archivos de la anterior ya no existen, y algún navegador puede recordar una descarga fallida. Los reintentos se probaron solo en Chromium.
- Contra el código anterior fallaban 5 tests del front y 4 de los 7 recorridos de `loading.spec.ts`. Uno de esos 5 esperaba mal el texto de un precio ínfimo y se corrigió.

## Resultado
- PR: [PR #61](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/61) · Qué cambió: carga inicial un 35 % más chica, reintentos sin recargar y dos detalles corregidos · Pendientes → ninguno
