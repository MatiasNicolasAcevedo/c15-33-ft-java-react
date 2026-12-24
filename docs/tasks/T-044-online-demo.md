# T-044 · Publicar una demo online
- Estado: Hecha (PR #49 mergeado; publicada con T-058) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-044-online-demo` (desde `main` actualizado) · Depende de: T-037, T-039 y T-042 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Una demo que se abre con un clic vale más que un README: casi nadie clona un repositorio para evaluarlo.

**Decisión del dueño (2026-12-23):** opción A, GitHub Pages con la API simulada en el navegador.

**Opciones** (precios consultados el 2026-12-23)

| Opción | Costo | Qué se ve | En contra |
|---|---|---|---|
| **A. Solo el front en GitHub Pages, con la API simulada en el navegador** (recomendada) | US$ 0 | abre al instante, siempre disponible, con todos los recorridos; cada visita tiene sus propios datos | no ejecuta el back: hay que decirlo a la vista y enlazar el código, los tests y Swagger en capturas |
| B. App completa en Railway | US$ 5 por mes con US$ 5 de uso incluido; estimado US$ 5 a 12 por mes con Java y MySQL siempre encendidos | el sistema real | costo fijo; antes hay que limitar los intentos de login y reiniciar los datos |
| C. Back gratis en Render y base aparte | US$ 0 a 5 por mes | el sistema real | se duerme a los 15 minutos y tarda cerca de un minuto en despertar; 512 MB justos para Java; la MySQL gratuita de Aiven cerró en 2026 |

Fuentes: [Railway](https://docs.railway.com/pricing/plans), [Render gratis](https://render.com/docs/free), [precios de Render](https://render.com/pricing.md), [Aiven](https://aiven.io/docs/products/mysql/concepts/mysql-free-tier), [límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

**Recomendación:** A. No cuesta nada, no se cae cuando alguien la mira y no expone un login ni una base. Se puede pasar a B más adelante sin tirar trabajo.

## Objetivo
Un enlace público muestra los recorridos principales y deja claro qué es simulado.

## Alcance
- Incluye: (si se elige A) modo de build de demo que responde a la API desde el navegador, con los mismos datos e ilustraciones de `seed-demo.sh`; nada de esto entra en el build normal.
- Banda visible «Demo: datos simulados en tu navegador, sin relación con Airbnb», con enlace al repositorio y entrada en un clic como huésped o anfitrión, sin pedir datos personales.
- Workflow de publicación en GitHub Pages desde `main` y rutas que funcionen al recargar.
- Si se elige B o C: rehacer el alcance de esta tarea antes de empezar.
- **No incluye:** publicar sin la decisión del dueño, dominios propios ni analítica.

## Leer antes
- `frontend/airbnb_clone/src/services/`, `src/test/msw/`
- `.github/workflows/ci.yml`

## Archivos previstos
- crear: `src/demo/`, `.github/workflows/demo.yml` · modificar: `vite.config.js`, README

## Tests
- El build normal no contiene el código de demo.
- Recorrido de punta a punta sobre el build de demo, sin back: buscar, reservar, ver el viaje, publicar.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia (2026-12-23): 409 tests del back (95,15 % de líneas) y 364 del front (94,12 %; en `main`, 94,19 %: la diferencia es el arranque en `main.jsx`, que no se mide con tests unitarios y se recorre en `online-demo.spec.ts`)
- [x] El enlace público abre y se puede recargar en un detalle. Evidencia (2026-12-24): las 12 pruebas de `online-demo.spec.ts` contra el sitio publicado, en Chromium, a 1280 y 375 px; recargar `property-detail/casa-del-lago` da 200
- [x] Ningún dato escrito en la demo sale del navegador. Evidencia: `online-demo.spec.ts` falla si la página hace un pedido fuera del sitio o que no sea GET, a 1280 y 375 px

## Notas de implementación
- **Cómo funciona:** `npm run build:demo` (`vite --mode demo`, `demo.vite.js`) deja el sitio en `dist-demo/`. `src/demo/demoApi.js` reemplaza `fetch` solo para las rutas de la API y guarda los datos en `localStorage`. Sin service worker: funciona también en ventanas privadas y al recargar sin caché.
- **Las fotos** de las propiedades de demo se publican en la misma ruta que usa la API. Las que sube un visitante se achican y quedan en su navegador; por eso los componentes piden la URL a `getImageUrl`.
- **El build normal no cambia:** `IS_DEMO` es falso y Vite quita ese código. `grep -rlE "clonair-demo|demo-guest|Entrar como" dist` no encuentra nada.
- **Fidelidad:** comparé 71 pedidos (sesión, perfil, propiedades, reservas y borrados, con sus errores) contra la API real: mismos códigos, campos y motivos de error. La única diferencia es el orden de los usuarios. `seed.test.js` falla si las propiedades dejan de coincidir con `seed-demo.sh`; las reglas del back no se comparan solas, así que un cambio en ellas también hay que hacerlo en `demoApi.js`.
- **Rutas:** se publica un archivo por pantalla fija y por propiedad de demo, así recargarlas da 200. El resto sale por `404.html`: se ve bien, con código 404.
- De una cuenta creada en la demo no se guarda la contraseña: para volver a entrar se acepta cualquiera.
- **Publicación:** en este fork no se puede activar GitHub Pages. Ver [T-058](T-058-demo-repo.md).

## Resultado
- PR: [PR #49](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/49) · Qué cambió: demo online, publicada en https://matiasnicolasacevedo.github.io/clonair-demo/ (T-058) · Pendientes → el README la muestra en T-043
