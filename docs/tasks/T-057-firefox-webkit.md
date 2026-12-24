# T-057 · Probar la app en Firefox y WebKit
- Estado: Hecha (PR #63 mergeado) · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4
- Rama: `claude/project-thread-02euqr`, nombre asignado por el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
La app se había probado solo en Chromium. El reintento de una descarga (T-055) y el orden de las fotos (T-056) dependen de cómo se comporta cada navegador.

## Objetivo
Los recorridos de punta a punta y los de la demo pasan en Firefox y WebKit, y cada PR lo comprueba.

## Alcance
- Incluye: elegir el navegador con `E2E_BROWSER`, corregir las fallas de la app que aparezcan y sumar los dos a la CI.
- **No incluye:** probar en un Safari o un iPhone reales. WebKit es el motor de Safari, no Safari.

## Tests
- Primero, el que reproduce la falla: `PropertiesUpdateForm.test.jsx`, «si los datos nuevos llegan antes de que se redibuje la pantalla…».
- `reservation.spec.ts`, «la confirmación queda a la vista aunque la página se acorte al reservar»: sin el arreglo falla en WebKit.
- Los recorridos que ya había, en los dos navegadores nuevos.

## Criterios de aceptación
- [x] Los recorridos de punta a punta pasan en Firefox y WebKit, a 1280 y 375 px, contra el build normal
- [x] Los de la demo online también
- [x] Cada falla de la app tiene un test que fallaba antes del arreglo
- [x] La CI corre los dos navegadores sin demorar los checks que ya había. Evidencia: PR #63 sobre `8c8e5c8`: `e2e` 3 min 56 s, WebKit 3 min 55 s y Firefox 4 min 41 s, en paralelo; en el job `demo`, 52 s más (2 min 5 s en total)
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa

## Notas de implementación
- **Falla de la app:** al guardar una propiedad en la demo con WebKit, el formulario quedaba en «Guardando…» para siempre, con las fotos viejas. Se rearmaba solo porque «Cargando…» lo desmontaba, y si los datos llegan antes de que React dibuje, ese paso no ocurre. Ahora se rearma con una clave que cambia al guardar. Con la API real no se vio: hay una red de por medio, pero el código es el mismo.
- Para reproducirla en jsdom hay que dejar `window.event` vacío: `user-event` lo deja puesto y React dibuja enseguida.
- **Otra falla de la app, en WebKit:** al reservar con la página cerca del final, la confirmación quedaba fuera de la vista. La página se acorta, el navegador recorta la posición y se pierde el desplazamiento de `focus()`, que en WebKit llega después. Pasó en 86 de 150 intentos a 375 px; medir la página antes de enfocar la ocultaba. `focusNotice` enfoca y desplaza en el acto; lo usan también los avisos de borrar, cancelar un viaje y guardar, que siguen el mismo patrón, aunque ahí no se la reprodujo.
- La encontró la CI: una de dos ejecuciones de WebKit falló en un commit que solo cambiaba docs.
- Con mucha carga, una prueba escribía la contraseña en «Mail» (1 de 70): el diálogo toma el foco un cuadro después de abrirse. Las pruebas ahora lo esperan con `expectDialogReady`, como `findFocusedDialog` en los tests del front.
- **Falla de la prueba, no de la app:** la demo recargaba la página con código todavía en camino; Firefox y WebKit anotan esa cancelación como error. Ahora se espera al catálogo.
- Reintento de T-055: ante un `import()` que falló, Firefox 155 y WebKit 26.6 lo vuelven a pedir; Chromium 153 no. `retry.vite.js` hace falta por Chromium y funciona en los tres.
- Orden de fotos de T-056: sin fallas propias en ninguno.
- Playwright no admite `isMobile` en Firefox: ahí 375 px prueba el ancho, no un celular. Por eso las pruebas preguntan `isNarrow(page)`.
- La nube no puede bajar los navegadores (`cdn.playwright.dev` y `playwright.download.prss.microsoft.com` rechazados); la imagen oficial de Playwright los trae. Comando en [TESTING](../TESTING.md) §3.
- Lo que WebKit en Linux no muestra: el selector de fechas de Safari (acá el campo se ve vacío), que Safari no enfoca los botones al hacer clic y que Tab saltea los enlaces.
- Sin placa de video, WebKit abre los diálogos en 0,6 a 2,7 s porque dibuja unos 4 cuadros por segundo con el fondo desenfocado. No se comprobó en una Mac.

## Resultado
- `verify.sh` en verde: 465 tests del back (96,01 % de líneas) y 445 del front (95,58 %; antes, 444 y 95,57 %).
- Punta a punta contra el build normal servido con `nginx.conf`: 70 en verde en cada navegador. Demo online: 12 en verde en cada uno; antes del arreglo fallaban 4 en Firefox y 4 en WebKit.
- PR: [PR #63](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/63) · Pendientes → ninguno
