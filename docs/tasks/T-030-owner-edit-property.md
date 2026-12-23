# T-030 · Hacer que editar una propiedad guarde los cambios
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] En el navegador: cambiar precio y foto, recargar y ver ambos cambios (375 y 1280)

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
