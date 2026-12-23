# T-040 · Editar el perfil propio
- Estado: Hecha (PR #45 mergeado) · Prioridad: P2 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-64p996` (la que asignó el entorno, en lugar de `feat/T-040-edit-profile`) · Depende de: — · Spec/ADR: —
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa. Evidencia: 2026-12-23, con `main` incorporada (PR 44), 381 → 409 tests del back (93,61 % → 95,14 % de líneas) y 213 → 220 del front (91,35 % → 91,59 %, con Node 24)
- [x] Los usuarios creados por los scripts, con país `AR`, pueden guardar. Evidencia: `demo-owner` desde el navegador; `demo-admin` por la API con el país en `AR`; `profile.spec.ts` usa una cuenta con `AR`
- [x] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR. Evidencia: guardado y error por campo; 26 pruebas de punta a punta contra `dev.sh`. Las capturas están en los archivos del proyecto (`etapa4/T-040/`), no incrustadas en el PR

## Notas de implementación
- Permisos primero: sin el endpoint, los tests nuevos daban 405 en lugar de 200 y 403.
- El permiso se comprueba antes de leer el perfil: un id que no existe da 403, igual que uno ajeno.
- `AR` se muestra como «Argentina» y se guarda así, que es lo que usan el registro y la lista. Un país que no está en la lista se conserva.
- `ApiError` lleva ahora `errors`, el motivo de cada campo que rechazó la API. Las demás pantallas no lo usan todavía (Backlog, De T-022).
- El campo de descripción es un `textarea` propio: el de Material Tailwind no asocia su etiqueta.
- `demo.spec.ts` deja de comprobar que el perfil no se edite; lo reemplaza `profile.spec.ts`.

## Resultado
- Qué cambió: `PUT /v1/api/user/{id}` y «Información personal» editable · Pendientes → el teléfono del registro (Backlog, De T-040)
