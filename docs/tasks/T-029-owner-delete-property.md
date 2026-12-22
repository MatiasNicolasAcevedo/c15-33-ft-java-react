# T-029 · Permitir que el dueño borre una propiedad desde la app
- Estado: En revisión · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-ylgyn6` (asignada por la nube, en lugar de `fix/T-029-owner-delete-property`) · Depende de: T-017, T-021
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), U-9. El botón «Eliminar» de `PropertieCard` (línea 80) llama a `handleCancel`, que `PropertiesUser` (línea 241) no le pasa: no hace nada útil. La API sí permite el borrado. Va después de T-017: antes, habilitarlo eliminaría la cuenta del dueño.

## Objetivo
El dueño borra una propiedad desde «Propiedades», con confirmación, y la lista se actualiza solo si la API lo confirmó.

## Alcance
- Incluye: diálogo de confirmación con el nombre de la propiedad, llamada a `deleteProperty`, mensaje de error si falla (hoy `deleteProperty` se traga el error).
- **No incluye:** editar propiedades (T-030), panel de ADMIN (T-026).

## Leer antes
- `frontend/airbnb_clone/src/components/cards/PropertieCard/PropertieCard.jsx`
- `frontend/airbnb_clone/src/components/owner/PropertiesUser/PropertiesUser.jsx`
- `frontend/airbnb_clone/src/services/apiRequests.jsx` → `deleteProperty`

## Tests
- **Primero el test que falla** (RTL + MSW): «Eliminar» y confirmar → se llama a `DELETE /property/{id}` y la tarjeta desaparece.
- Cancelar no llama a la API; 403 o red caída → mensaje y la tarjeta sigue.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 158 tests del back y 66 del front en verde; el front sube de 66,77 % a 67,91 % y el back no cambió
- [ ] En el navegador (375 y 1280): el usuario demo borra una de dos propiedades, conserva la otra y su sesión. Evidencia: Chromium con la API real en ambos anchos, también al recargar; además, cancelar con Escape y reintentar tras un corte de conexión simulado

## Notas de implementación
- Sin el arreglo fallan los 10 tests nuevos:
  ```
  Unable to find role="button" and name "Eliminar Casa"
  ```
- `DeletePropertyDialog` confirma y muestra los errores; `PropertiesContainer` quita la propiedad de la lista solo si la API confirmó.
- `deleteProperty` ahora lanza `ApiError`; `AdminPanel` ya lo captura (sus avisos quedan para T-026).
- El `Dialog` de Material Tailwind necesita `aria-label`: su `aria-labelledby` apunta a un id que no existe.
- La CI falló una vez en `Forms.test.jsx` (T-020): el diálogo tardó más de 1 s en cerrarse. Con ocho corridas simultáneas fallaban 4 de 16; con las esperas nuevas, ninguna. Las comprobaciones no cambiaron.
- Pendiente: revisión independiente y merge, después de #26.

## Resultado
- PR: [PR #28](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/28) · Qué cambió: el dueño borra sus propiedades desde «Propiedades», con confirmación y errores visibles · Pendientes → editar (T-030), borrado por ADMIN (T-026)
