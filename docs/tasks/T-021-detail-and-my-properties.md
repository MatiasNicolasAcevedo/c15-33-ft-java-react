# T-021 · Abrir el detalle por URL y listar las propiedades del dueño
- Estado: Lista · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `fix/T-021-detail-and-my-properties` · Depende de: T-012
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] En el navegador: abrir `/property-detail/{id}` en una pestaña nueva muestra la propiedad (375 y 1280)
- [ ] El usuario demo ve en «Propiedades» la que acaba de crear

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
