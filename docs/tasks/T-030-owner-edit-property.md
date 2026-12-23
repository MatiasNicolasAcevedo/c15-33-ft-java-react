# T-030 · Hacer que editar una propiedad guarde los cambios
- Estado: Hecha (PR #30 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `fix/T-030-owner-edit-property` · Depende de: T-012, T-018, T-021, T-022
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), U-10. `PropertiesUpdateForm` dice guardar y solo escribe en la consola. Además, `PUT /property/{id}` con una foto nueva responde 200 pero el detalle sigue mostrando la anterior: `update` (`property/PropertyServiceImp.java`) no asocia las imágenes nuevas a la propiedad.

## Objetivo
El dueño edita los datos y las fotos de su propiedad y ve los cambios al recargar.

## Alcance
- Incluye: asociar las imágenes nuevas y quitar las reemplazadas en la API; conectar el formulario con todos los campos que exige `PUT`; errores visibles.
- **No incluye:** edición de perfil, orden de fotos.

## A tener en cuenta
- Editar sin elegir fotos hoy da 400 y conserva las que había (T-018); la API exige al menos una foto (T-022): definir cómo guardar cambios sin tocar las fotos.
- La edición acepta las categorías en minúsculas y devuelve los campos rechazados en `errors` (T-022).
- `PropertieCard` ya no enlaza a `/properties-form` (T-021): agregar ese acceso.

## Leer antes
- `frontend/airbnb_clone/src/components/owner/PropertiesUpdateForm/PropertiesUpdateForm.jsx`
- `backend/src/main/java/com/clonair/back/property/PropertyServiceImp.java` → `update`
- `backend/src/main/java/com/clonair/back/image/ImageServiceImp.java` → `updatePropertyImages`

## Tests
- **Primero los tests que fallan**: integración, `PUT` con foto nueva → el detalle devuelve la nueva y no la anterior; RTL, «Guardar» llama a `PUT` y muestra el resultado.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 217 tests del back y 83 del front en verde; el back sube de 92,01 % a 92,33 % y el front de 68,45 % a 72,87 %
- [x] En el navegador: cambiar precio y foto, recargar y ver ambos cambios (375 y 1280). Evidencia: Chromium con la API real en ambos anchos, precio de 100 a 245,5 y foto nueva; también con una foto del mismo nombre que la guardada

## Notas de implementación
- Rama real: `claude/project-thread-bxabsj` (asignada por el entorno).
- Sin el arreglo fallan los 4 casos nuevos de `PropertyLifecycleIntegrationTest`: el detalle sigue con la foto anterior, de dos fotos con el mismo nombre queda una, y editar sin fotos da 400.
- Fotos: sin elegir ninguna se conservan las que hay; si se eligen, reemplazan a todas. En la API, `images` es obligatorio solo en el alta (`PropertyRequest.OnCreate`).
- Una foto con el mismo nombre que una guardada actualiza esa fila y conserva su id, como antes. Cada fila se usa una sola vez: los celulares suelen repetir el nombre.
- `update` es una sola transacción: si se rechaza una foto no se guarda nada.
- La API ahora devuelve `services`: sin eso, guardar borraba los servicios. Con ese dato también funciona el filtro por servicio, que estaba en el Backlog.
- La ruta pasa a `/properties-form/:id` y la propiedad se busca entre las del usuario, porque el detalle público no dice de quién es.
- Si la sesión vence al guardar, se cierra pero el formulario sigue abierto con lo escrito.
- Las opciones de los formularios salieron de `PropertyRegister.jsx` a `propertyOptions.js`, sin cambios.
- En `PropertiesContainer.test.jsx` las búsquedas del enlace a la propiedad ahora incluyen el país: «Editar Casa» también contiene «Casa».

## Resultado
- PR: [PR #30](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/30) · Qué cambió: el dueño edita los datos y las fotos de su propiedad desde «Propiedades» · Pendientes → agregar o quitar una sola foto (Backlog)
