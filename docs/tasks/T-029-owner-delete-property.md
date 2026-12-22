# T-029 · Permitir que el dueño borre una propiedad desde la app
- Estado: Lista · Prioridad: P0 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `fix/T-029-owner-delete-property` · Depende de: T-017, T-021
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] En el navegador (375 y 1280): el usuario demo borra una de dos propiedades, conserva la otra y su sesión

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
