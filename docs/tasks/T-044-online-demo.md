# T-044 · Publicar una demo online
- Estado: Bloqueada (decisión del dueño) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-044-online-demo` (desde `main` actualizado) · Depende de: T-037, T-039 y la decisión del dueño · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
Una demo que se abre con un clic vale más que un README: casi nadie clona un repositorio para evaluarlo. Falta que el dueño elija dónde y con qué costo.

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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] El enlace público abre y se puede recargar en un detalle
- [ ] Ningún dato escrito en la demo sale del navegador

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
