# T-035 · Dar a Clonair su propia marca
- Estado: Lista · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-035-own-brand` (desde `main` actualizado) · Depende de: — · Spec/ADR: —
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [ ] `grep -rni 'airbnb' frontend/airbnb_clone/src frontend/airbnb_clone/index.html` solo encuentra el aviso de que no hay relación
- [ ] La consola del navegador no muestra un 404 por el ícono
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
