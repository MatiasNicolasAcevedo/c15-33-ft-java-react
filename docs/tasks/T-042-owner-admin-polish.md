# T-042 · Pulir la publicación y el panel de administración
- Estado: Lista · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [ ] El panel no se desplaza de costado a 375 px
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
