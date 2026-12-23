# T-035 · Dar a Clonair su propia marca
- Estado: Hecha (PR #41 mergeado) · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-5uf078`, asignada por el entorno (prevista: `feat/T-035-own-brand`; desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
El encabezado y la página de error muestran el logo y el nombre de Airbnb, que son marcas ajenas; el README llama al proyecto Clonair. La pestaña dice «Airbnb Clone» y pide `/vite.svg`, que no existe. Al pie de la página no hay nada: ni qué es el proyecto ni un enlace al código.

## Objetivo
Quien abre la app ve una marca propia, sabe que es un proyecto de portfolio y llega al repositorio.

## Alcance
- Incluye: logo SVG propio (ícono y nombre «Clonair») en lugar de `LogoIcon`, legible a 375 px.
- Ícono de la pestaña, `<title>` y descripción en `index.html`; título por pantalla («Casa del lago · Clonair»).
- Pie de página en todas las pantallas: proyecto de portfolio sin relación con Airbnb, enlace al repositorio y equipo de No Country.
- Enlace «Saltar al contenido».
- **No incluye:** cambiar la paleta, rediseñar la barra de búsqueda (T-041) ni agregar una librería de íconos o de títulos.

## Leer antes
- `frontend/airbnb_clone/src/assets/logoicon/LogoIcon.jsx`, `frontend/airbnb_clone/src/components/root/Root.jsx`, `frontend/airbnb_clone/src/components/errorPage/ErrorPage.jsx`
- `frontend/airbnb_clone/index.html`

## Archivos previstos
- modificar: los anteriores y las pantallas que definen su título · crear: `components/footer/`, `hooks/useTitle.js`, `public/favicon.svg`

## Tests
- RTL: el logo se llama «Clonair»; el pie enlaza al repositorio; el título cambia al pasar de la home a un detalle; axe sin fallas graves.
- Primero el test del enlace «Saltar al contenido»: recibe el foco con Tab y lleva a `main`.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa. Evidencia: 2026-12-23, 301 tests del back y 187 del front (90,35 % → 90,62 % de líneas), con Node 22 y 24
- [x] `grep -rni 'airbnb' frontend/airbnb_clone/src frontend/airbnb_clone/index.html` solo encuentra el aviso de que no hay relación. Evidencia: una sola línea, en `Footer.jsx`
- [x] La consola del navegador no muestra un 404 por el ícono. Evidencia: Chromium sin errores ni respuestas 4xx en la home y el detalle; `brand.spec.ts` comprueba que el ícono se sirva como SVG
- [x] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR. Evidencia: home, detalle, página inexistente y «Saltar al contenido»; 20 pruebas de punta a punta contra `dev.sh`. Las capturas están en los archivos del proyecto (`etapa4/T-035/`), no incrustadas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Antes del cambio, el test de «Saltar al contenido» fallaba con `Unable to find an accessible element with the role "link" and name "Saltar al contenido"`.
- El logo son dos casas iguales, una detrás de la otra. El dibujo está solo en `public/favicon.svg`; el nombre es texto HTML para que no dependa de una fuente dentro del SVG.
- El enlace del logo pasa de «Ir al inicio» a «Clonair, ir al inicio»: el nombre accesible tiene que incluir el texto visible. Por eso cambia esa línea de `NavBar.test.jsx`.
- «Saltar al contenido» mueve el foco sin desplazar la página, porque la cabecera fija taparía el comienzo del contenido.
- Los avisos de `ProtectedRoute` también definen su título; si no, quedaría el general.
- Las capturas del README todavía muestran el logo anterior: las rehace T-043.

## Resultado  _(al cerrar)_
- PR: [PR #41](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/41) · Qué cambió: marca propia, título por pantalla, pie de página y «Saltar al contenido» · Pendientes → T-043 (capturas del README)
