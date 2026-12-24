# T-056 · Elegir la portada y ordenar las fotos
- Estado: En revisión · Prioridad: P2 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: después de la 4, desde el Backlog (sección de T-046)
- Rama: `claude/project-thread-ka5j4t`, nombre asignado por el entorno (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
La primera foto es la portada, pero las nuevas van siempre al final: para cambiarla hay que quitar y volver a subir las demás.

## Objetivo
El propietario elige la portada y el orden de las fotos al publicar y al editar.

## Alcance
- Incluye: elegir la portada y mover cada foto, con teclado y en celular; vista previa de las fotos nuevas; lo mismo en la demo online. Además, que en la demo dos fotos idénticas no compartan id y que `DELETE img/{id}` no borre la última foto.
- **No incluye:** arrastrar y soltar, ni cambios de esquema (la columna `position` ya existía).

## Tests
- Primero, los que fallan por HTTP: orden nuevo, lugar de las fotos nuevas, borrar la última foto y dos borrados simultáneos.
- Punta a punta: cambiar la portada y ordenar con el teclado; en la demo, quitar una de dos fotos idénticas.

## Criterios de aceptación
- [x] Al publicar y al editar se elige la portada y el orden, también entre fotos guardadas y nuevas. Evidencia: `PropertyRegister.test.jsx`, `PropertiesUpdateForm.test.jsx`, `owner-property.spec.ts`
- [x] Se puede hacer solo con el teclado sin perder el foco, y en 375 px sin desplazamiento horizontal ni fallas de axe. Evidencia: los mismos tests
- [x] La API guarda el orden y rechaza con 400 los lugares inválidos sin cambiar nada. Evidencia: `PropertyLifecycleIntegrationTest`
- [x] La última foto no se puede borrar, tampoco con dos borrados simultáneos. Evidencia: `ImageOwnershipIntegrationTest`, `PropertyLifecycleIntegrationTest`
- [x] En la demo online funciona igual, y dos fotos idénticas se quitan por separado. Evidencia: `demoApi.test.js`, `online-demo.spec.ts`
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa

## Notas de implementación
- Contra el código anterior fallaban 6 de 62 casos del back. Por ejemplo, borrar la última foto daba 204, y dos borrados simultáneos dejaban la propiedad sin fotos.
- Contrato: el orden de `keptImageIds` pasa a ser el de las fotos (antes se ignoraba), así que cambiaron dos tests que comprobaban lo anterior. `newImagePositions` es nuevo y opcional: sin él, las fotos nuevas van al final, como antes. En el alta alcanza con el orden de `images`.
- Se ordena con botones y no arrastrando: sirven igual con teclado, dedo y lector de pantalla.
- Una foto quitada sigue a la vista hasta guardar, pero no cuenta como lugar. Ahora también se puede quitar una foto recién elegida.
- `deleteOwned` usa `READ_COMMITTED`: tiene que leer de qué propiedad es la foto antes de bloquearla, y con el nivel por defecto no vería el borrado que esperó.
- Dos tests de permisos y de borrado suman una segunda foto a su propiedad, porque borraban la única.
- Revisión: al mover con el teclado, la foto cambiaba de fila y el botón enfocado quedaba fuera de la pantalla. `owner-property.spec.ts` lo reproduce en los dos anchos; ahora la página lo sigue. Además, un aviso igual al anterior se vuelve a anunciar.
- Demo: el id de una foto subida es la imagen más `#` y un código, que el navegador ignora al mostrarla.

## Resultado
- `verify.sh` en verde: 465 tests del back (96,01 % de líneas; antes, 460 y 95,91 %) y 444 del front (95,57 %, con Node 24; antes, 437 y 95,44 %), con T-055 incorporada.
- Punta a punta con el Chrome de GitHub, en 1280 y 375 px: las 68 pruebas en verde. 60 corrieron contra `dev.sh` y las de `loading.spec.ts` que necesitan el build, contra `vite preview`. Demo online: 12 en verde.
- Capturas a 375 y 1280 px en `etapa4/T-056/` de los archivos del proyecto.
- PR: [PR #62](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/62) · Pendientes → ninguno
