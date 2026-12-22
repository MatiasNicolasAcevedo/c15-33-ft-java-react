# T-021 · Abrir el detalle por URL y listar las propiedades del dueño
- Estado: En revisión · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-n3m758` (asignada por la nube, en lugar de `fix/T-021-detail-and-my-properties`) · Depende de: T-012
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), U-2 y U-6. `DetailContainerCard` toma los datos solo de `location.state`: al recargar o abrir un enlace a `/property-detail/{id}` rompe y muestra 404. `PropertiesContainer` lee el id de `useLocation()`, que no lo tiene, y muestra «No tenés ninguna propiedad» aunque existan. `PropertiesUser` y `PersonalInfoForm` tienen el mismo problema con `state`.

## Objetivo
El detalle se carga con el id de la URL y «Propiedades» muestra las del usuario con sesión.

## Alcance
- Incluye: detalle con `getProperty(id)` y estados de carga, no encontrado y error; listado con el id del usuario; `PersonalInfoForm` sin romper al entrar por URL.
- **No incluye:** editar perfil (sin endpoint), reservas, rediseño.

## Leer antes
- `frontend/airbnb_clone/src/components/cards/DetailContainerCard/DetailContainerCard.jsx`
- `frontend/airbnb_clone/src/components/owner/PropertiesContainer/PropertiesContainer.jsx` (desde la línea 280)
- `frontend/airbnb_clone/src/components/owner/PropertiesUser/PropertiesUser.jsx`
- `frontend/airbnb_clone/src/components/user/PersonalInfoForm/PersonalInfoForm.jsx`

## Tests
- **Primero los tests que fallan**: detalle montado sin `state` → muestra el título traído de la API; id inexistente → mensaje propio.
- «Propiedades» con un OWNER con dos propiedades → muestra las dos.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, 158 tests del back y 56 del front en verde; el front sube de 56,24 % a 66,77 % y el back no cambió
- [x] En el navegador: abrir `/property-detail/{id}` en una pestaña nueva muestra la propiedad (375 y 1280). Evidencia: Chromium con la API real en ambos anchos; también al recargar, con un id inexistente, con la API caída y con un token inválido
- [x] El usuario demo ve en «Propiedades» la que acaba de crear. Evidencia: dos propiedades creadas por la API, una activa y una inactiva; las dos aparecen y abren su detalle

## Notas de implementación
- Sin el arreglo fallan 17 tests, entre ellos:
  ```
  TypeError: Cannot destructure property 'title' of 'state' as it is null.
  ```
- El detalle siempre pide los datos a la API: se quitó el `state` de los enlaces, que al recargar podía mostrar datos viejos.
- `src/hooks/useLoad.js` resuelve carga, error, reintento y respuestas tardías; `LoadingState` y `LoadError` son sus pantallas.
- Un token vencido da 401 aunque el detalle sea público: `getProperty` repite el pedido sin token.
- «Eliminar» aparece cuando `PropertieCard` recibe `handleCancel` (T-029). La tarjeta ya no enlaza a `/properties-form`: T-030 tiene que agregar ese acceso.
- Pendiente: revisión independiente y merge, después de #23.

## Resultado
- PR: [PR #26](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/26) · Qué cambió: el detalle se abre por enlace, «Propiedades» muestra las del usuario con sesión e «Información personal» se abre por URL · Pendientes → borrar (T-029), editar (T-030)
