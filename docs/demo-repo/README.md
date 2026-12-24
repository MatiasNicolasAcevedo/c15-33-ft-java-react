# Repositorio de la demo online

En este repositorio no se puede activar GitHub Pages: es un fork y el dueño del original lo tiene deshabilitado. Separarlo del original borraría los PR. Por eso la [demo](https://matiasnicolasacevedo.github.io/clonair-demo/) se publica desde un repositorio aparte, [clonair-demo](https://github.com/MatiasNicolasAcevedo/clonair-demo), que solo contiene el workflow.

[`publish.yml`](publish.yml) baja `main` de acá, que es público, construye la demo, la prueba en Chromium y la publica. No usa tokens ni secretos. Corre todos los días, a mano (Actions → Publish demo → Run workflow) y al cambiar el repositorio de la demo. La dirección sale del nombre de ese repositorio: `https://<usuario>.github.io/<repositorio>/`.

## Cómo se armó

1. Crear un repositorio público, que no sea un fork, con rama `main`.
2. En ese repositorio, Settings → Pages → Source → «GitHub Actions». Va antes que el workflow: sin esto, el primer `publish` falla.
3. Copiar `publish.yml` en `.github/workflows/publish.yml` y un README que enlace a este repositorio.
4. Comprobar el sitio a 1280 y 375 px, y recargar el detalle de una propiedad. Después, enlazarlo en el README de acá (T-043).

## Para tener en cuenta

- Un cambio de `main` tarda hasta un día en verse, salvo que se corra a mano.
- GitHub apaga los workflows programados de un repositorio público tras 60 días sin actividad: se vuelven a encender desde Actions. El sitio sigue publicado.
- La copia de `publish.yml` no se actualiza sola: si cambia acá, hay que copiarla.
