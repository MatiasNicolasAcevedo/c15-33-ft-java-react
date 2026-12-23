# T-032 · Corregir «Borrar usuario» del panel de ADMIN, que borra a otro
- Estado: Hecha (PR #33 mergeado) · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-n7j1hn` (asignada por la nube, en lugar de `fix/T-032-admin-delete-user`) · Depende de: T-026
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Encontrada al probar T-026. `AdminPanel` dibuja un diálogo por fila, todos con el mismo estado: al tocar «Borrar Usuario» se abren todos y queda arriba el de la última fila. Confirmar borra a ese usuario, con todas sus propiedades. Además, si la API rechaza el borrado, el panel no avisa.

## Objetivo
ADMIN borra al usuario que eligió, sabe a quién está por borrar y ve el motivo si falla.

## Alcance
- Incluye: un solo diálogo que nombra al usuario; quitarlo de la lista solo si la API lo confirmó; errores visibles; comprobar si el borrado de propiedades del panel tiene la misma falla.
- **No incluye:** cambios en la API, errores al cargar usuarios o propiedades, rediseño o accesibilidad general del panel.

## Leer antes
- `frontend/airbnb_clone/src/components/admin/AdminPanel.jsx`
- `frontend/airbnb_clone/src/components/owner/DeletePropertyDialog/DeletePropertyDialog.jsx`
- `frontend/airbnb_clone/src/services/apiRequests.jsx` → `deleteUser`

## Tests
- **Primero el test que falla** (RTL + MSW): con varios usuarios, borrar uno del medio → `DELETE /user/{id}` con su id y los demás siguen en la lista.
- Cancelar no llama a la API; 403, 404 o red caída → mensaje y el usuario sigue.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 300 tests del back (92,51 % de líneas, igual) y 130 del front (84,73 % → 85,62 %)
- [x] En el navegador (375 y 1280), con la API real: ADMIN borra a un usuario del medio de la lista; se van solo esa cuenta y sus propiedades. Evidencia: Chromium con datos locales; un solo diálogo, los otros dos propietarios conservan su propiedad y sigue así al recargar. También cancelar y reintentar tras un corte de red simulado

## Notas de implementación
- Antes del arreglo, al pedir borrar al segundo de tres usuarios:
  ```
  AssertionError: expected [ 'user-test-3' ] to deeply equal [ 'user-test-2' ]
  ```
- El borrado de propiedades del panel tenía la misma falla y ya la corrigió T-026; su test sigue en verde.
- `ConfirmDeleteDialog` (en `components/shared`) reúne lo que era de `DeletePropertyDialog`; ahora lo usan ese diálogo y `DeleteUserDialog`. Los tests del borrado de propiedades no cambiaron.
- `deleteUser` se tragaba el error; ahora lanza `ApiError`, como `deleteProperty`.
- La API ya borraba solo a la cuenta pedida (`PropertyLifecycleIntegrationTest`): la falla era del front.

## Resultado
- PR: [PR #33](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/33) · Qué cambió: «Borrar usuario» borra al elegido, lo nombra al confirmar y muestra los errores · Pendientes → avisar cuando falla la carga del panel (Backlog, De T-026)
