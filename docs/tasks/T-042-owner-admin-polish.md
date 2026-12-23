# T-042 · Pulir la publicación y el panel de administración
- Estado: Hecha (PR #47 mergeado) · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `fix/T-042-owner-admin-polish` (desde `main` actualizado) · Depende de: T-036 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
El alta no pide la ciudad y guarda «ciudad», que con T-036 y T-037 queda a la vista. Su diseño es distinto al de la edición y termina en «Enviar formulario». El panel mezcla idiomas («Username», «Country»), muestra identificadores internos y no avisa cuando falla la carga. «Propiedades» no distingue las inactivas.

## Objetivo
Publicar, administrar las propias propiedades y usar el panel se ve terminado y en un solo idioma.

## Alcance
- Incluye: alta con ciudad y con los mismos campos y diseño que la edición (un formulario compartido); el botón dice «Publicar» y, al terminar, lleva a la propiedad o a «Propiedades».
- «Parilla» → «Parrilla».
- «Propiedades»: marca de «Inactiva», botón «Publicar una propiedad» y estado vacío.
- Panel: columnas en español, sin identificadores, «Buscar» con etiqueta, error con «Reintentar» y un solo «Cerrar» en el listado de propiedades; tarjetas en celular en lugar de una tabla cortada.
- **No incluye:** nuevas acciones de ADMIN, agregar o quitar una sola foto ni cambios en la API.

## Leer antes
- `frontend/airbnb_clone/src/components/property/PropertyRegister.jsx`, `frontend/airbnb_clone/src/components/owner/`, `frontend/airbnb_clone/src/components/admin/AdminPanel.jsx`

## Archivos previstos
- modificar: los anteriores y sus tests

## Tests
- Primero el que falla: el alta envía la ciudad escrita.
- Panel: error de carga, axe (nunca se midió), búsqueda por etiqueta.
- Punta a punta: el recorrido de publicar sigue pasando con el campo nuevo.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [x] El panel no se desplaza de costado a 375 px
- [x] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Rama real: `claude/project-thread-9qrfr6`, la que asigna el entorno.
- Test que reproduce la falla, contra el código anterior: `AssertionError: expected 'ciudad' not to be 'ciudad'`.
- `property/PropertyForm.jsx` es el formulario de la edición (T-030), ahora compartido. El alta también permite guardar sin publicar.
- El alta termina en «Propiedades» y no en el detalle: `POST property` responde sin cuerpo y la tarea no cambia la API. El aviso viaja en el estado de la navegación y se borra al mostrarlo, para que no vuelva al recargar.
- «Parrilla» ya estaba corregido por T-036; ahora lo comprueba el test del alta.
- El panel es una sola tabla que en celular se muestra como tarjetas. Lleva los roles de ARIA a mano porque, con otro `display`, los navegadores dejan de anunciarla como tabla.
- Las pestañas del filtro por rol, que no se podían usar con el teclado, pasan a ser una lista. La búsqueda solo miraba el nombre: ahora también apellido y mail.
- Los campos obligatorios los controla el navegador, como en la edición. jsdom no ve los archivos que carga `user-event`, así que los tests usan `src/test/upload.js`; el recorrido de punta a punta lo prueba de verdad.
- Revisión: la prueba de punta a punta buscaba la ciudad en toda la página y coincidía con una propiedad de demo de la lista; ahora la busca en el detalle. Al repetirla en paralelo, dos copias podían publicar con el mismo título por empezar en el mismo milisegundo: el título lleva el número de repetición.
- Los tests del alta se reescribieron porque cambió la pantalla: cubren los mismos casos (400, 401, 403, red, éxito, fotos, límites, axe) y suman 413, 500, campos obligatorios y pedido único.

## Resultado  _(al cerrar)_
- `verify.sh` en verde, con T-037, T-039, T-040 y T-041 incorporadas: 409 tests del back y 331 del front. Cobertura del front: 94,19 % de líneas (antes 93,01 %).
- Punta a punta contra `dev.sh`: las 42 pruebas pasan, en 1280 y 375 px. Axe en el navegador suma «Propiedades», el panel y su listado, sin fallas graves ni desplazamiento de costado. El ADMIN se simula en el navegador.
- Capturas a 375 y 1280 px en el hilo del PR (`etapa4/T-042/` de los archivos del proyecto).
