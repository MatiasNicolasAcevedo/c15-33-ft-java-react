# T-046 · Errores por campo y fotos en los formularios
- Estado: Hecha (PR #52 mergeado) · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-jbmvbz`, la que asigna el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
El registro pide un teléfono a los propietarios y lo pierde. Cuando la API rechaza un dato, el registro y las propiedades muestran un texto general. Publicar no lleva a lo publicado. Para cambiar una foto hay que volver a subir todas.

## Objetivo
Los formularios guardan lo que piden, dicen qué corregir y dejan cambiar una sola foto.

## Alcance
- Incluye: teléfono en `POST auth/register`; el motivo de cada campo en el registro, el alta y la edición; `POST property` devuelve la propiedad creada y el alta lleva a su detalle; agregar o quitar una sola foto al editar; test de una foto válida junto a una inválida; la API simulada de la demo responde igual.
- **No incluye:** ordenar las fotos, textos y filtros (T-045), limpieza del back (T-047) ni cambios en el esquema.

## Leer antes
- `frontend/airbnb_clone/src/components/property/PropertyForm.jsx`, `frontend/airbnb_clone/src/components/forms/Forms.jsx`, `backend/src/main/java/com/clonair/back/image/ImageServiceImp.java`

## Tests
- Primero los que fallan, por HTTP: devolver la propiedad creada, conservar solo algunas fotos y nombrar el campo de una foto inválida.
- Punta a punta: publicar, agregar una foto y quitar otra; registrar un propietario y ver su teléfono en el perfil.

## Criterios de aceptación
- [x] El teléfono del registro queda en el perfil del propietario
- [x] Un 400 de la API marca cada campo en el registro, el alta y la edición, y el foco va al primero
- [x] El alta termina en el detalle de la propiedad creada, con un aviso que no vuelve al recargar
- [x] Al editar se quita o agrega una foto sin tocar las demás; nunca quedan 0 ni más de 10
- [x] Una foto válida junto a una inválida no cambia nada
- [x] La demo online responde igual y pasa sus pruebas
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [x] Probado en el navegador a 375 y 1280 px

## Notas de implementación
- Tests nuevos contra el código anterior: 12 fallas de 86. Por ejemplo, `create_returnsTheStoredProperty_likeItsDetail` recibía un cuerpo vacío y `update_whenSomePhotosAreKept…` perdía las fotos conservadas.
- `PUT property/{id}` acepta `keptImageIds`: los ids de las fotos que se conservan. Las de `images` se agregan al final. Vacío significa «ninguna»; si falta, todo sigue como antes (las nuevas reemplazan). Un id que no es de la propiedad da 400.
- Revisión: dos guardados simultáneos que conservaban fotos distintas dejaban la propiedad sin ninguna. El test lo reproduce (los dos daban 200); ahora `update` bloquea la fila de la propiedad antes de leer nada, como las reservas, y el segundo recibe 400.
- El teléfono es opcional en la API, también para un propietario: los scripts crean cuentas sin él. El formulario sigue pidiéndolo, ahora con al menos 8 dígitos y admite `+`, espacios y guiones. Si se desmarca «Soy propietario», no se manda.
- El error de formato de una foto lleva el nombre del campo del pedido: `images` en una propiedad, `file` en `PUT img/{id}`. `ImageFormat.detect` recibe ese nombre, y su test ahora también lo comprueba.
- El aviso del alta pasó de «Propiedades» al detalle, con su test.
- `shared/FieldError` y `hooks/useInvalidFocus` salen del perfil (T-040), que ahora los usa.
- Demo: dos fotos idénticas tienen el mismo id, porque el id es la imagen; quitar una quita las dos. En la API real no pasa.

## Resultado
- `verify.sh` en verde, con T-045 y T-047 incorporadas: 430 tests del back (95,61 % de líneas) y 404 del front (95,25 %).
- Punta a punta contra `dev.sh`: 46 pruebas en verde, en 1280 y 375 px. Demo online: 12 en verde.
- Capturas a 375 y 1280 px en `etapa4/T-046/` de los archivos del proyecto.
