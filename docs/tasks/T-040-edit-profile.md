# T-040 · Editar el perfil propio
- Estado: Lista · Prioridad: P2 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-040-edit-profile` (desde `main` actualizado) · Depende de: — · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
«Información personal» dice «Por ahora no se puede editar desde acá» y llama «Segundo nombre» al apellido. El endpoint está comentado en `UserController` y su servicio no comprueba de quién es el perfil.

## Objetivo
Cada usuario edita sus datos y los ve guardados al recargar.

## Alcance
- Incluye: `PUT /v1/api/user/{id}` con validación: nombre, apellido y país obligatorios (hasta 255), teléfono opcional (hasta 30) y descripción opcional (hasta 1000). 200 con el perfil actualizado.
- Solo el propio perfil; ADMIN tampoco edita los ajenos. El rol, el mail y la contraseña no se pueden cambiar por acá.
- Formulario editable con las etiquetas «Nombre» y «Apellido», país con `SelectField`, aviso de guardado y error por campo.
- El saludo del encabezado se actualiza sin recargar.
- **No incluye:** cambiar mail o contraseña, foto de perfil ni borrar la propia cuenta.

## Leer antes
- `backend/src/main/java/com/clonair/back/user/`
- `docs/ARCHITECTURE.md` (matriz de permisos)
- `frontend/airbnb_clone/src/components/user/PersonalInfoForm/PersonalInfoForm.jsx`, `frontend/airbnb_clone/src/context/authContext.jsx`

## Archivos previstos
- modificar: los anteriores, `UserRequest`, `PermissionMatrixIntegrationTest`, `apiRequests.jsx` y `e2e/tests/demo.spec.ts` (hoy comprueba que no se edite)

## Tests
- Primero los de permisos: sin sesión 401, perfil ajeno 403 (también ADMIN), propio 200.
- Enviar `role` o `username` en el cuerpo no cambia nada.
- RTL: guardar, error por campo, error de la API sin perder lo escrito.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [ ] Los usuarios creados por los scripts, con país `AR`, pueden guardar
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
