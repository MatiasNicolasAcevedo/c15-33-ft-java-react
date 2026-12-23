# T-026 · Proteger las pantallas según el rol
- Estado: Hecha (PR #31 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-4v5zag` (asignada por la nube, en lugar de `feat/T-026-role-based-routes`) · Depende de: T-017, T-020
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), U-7. `/admin-panel`, `/property-register` y `/properties` se abren sin sesión y `/account-settings` rompe. La API rechaza las acciones, así que es un problema de uso y no una fuga; el panel aparece vacío.

## Objetivo
Cada pantalla exige el rol que le corresponde y lleva al login o a un aviso si falta.

## Alcance
- Incluye: componente de ruta protegida (anónimo, USER, OWNER, ADMIN); matriz de permisos en `docs/ARCHITECTURE.md`; quitar la ruta `/test` y `Test.jsx`; permitir que ADMIN borre propiedades, como ya ofrece el panel (hoy la API responde 403; U-11), después de T-017; script local y documentado para crear un ADMIN, sin endpoint público (decisión del dueño, 2026-12-22).
- **No incluye:** otros permisos nuevos en la API, roles nuevos.

## Leer antes
- `frontend/airbnb_clone/src/routes/Routes.jsx`
- `frontend/airbnb_clone/src/context/authContext.jsx`
- `frontend/airbnb_clone/src/components/admin/AdminPanel.jsx`

## Tests
- Por cada rol y ruta: accede o se redirige.
- ADMIN borra una propiedad → 204 y el dueño sigue existiendo; USER → 403.
- Mientras se restaura la sesión no hay redirección falsa al recargar.
- Back: test de matriz rol × endpoint que falle si se agrega un endpoint sin regla.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, con T-030 incorporada, 300 tests del back (92,33 % → 92,51 % de líneas) y 124 del front (72,87 % → 84,73 %)
- [x] `/test` ya no existe. Evidencia: la URL muestra la página 404 (test y Chromium)
- [x] ADMIN local creado con el script, siguiendo solo la documentación. Evidencia: `./scripts/dev.sh` y `./scripts/create-admin.sh` (dos veces: es idempotente); el ADMIN entró al panel

## Notas de implementación
- Antes del cambio fallaban 2 tests del back y 23 del front:
  ```
  DELETE /v1/api/property/{id} · ADMIN → expected: 204 but was: 403
  '/admin-panel' · 'USER': Unable to find "Esta página es solo para administradores."
  ```
- No hay pantalla de login: el aviso abre el diálogo existente y, al ingresar, se ve la pantalla pedida sin cambiar la URL.
- Si la sesión vence con una pantalla abierta, `ProtectedRoute` la deja a la vista; si no, el alta perdería lo escrito y el aviso de T-020.
- El panel abría un diálogo por propiedad y confirmaba sobre la última de la lista: ahora hay uno solo, el `DeletePropertyDialog` de T-029.
- «Cuenta» trataba al ADMIN como propietario y le ofrecía «Propiedades», que es de OWNER.
- Chromium a 375 y 1280 con la API real: avisos sin sesión y con USER y OWNER, login desde el aviso, recarga, y ADMIN que borra una propiedad y conserva la otra y la cuenta del dueño.
- La CI usa Node 24 y la nube 22: `Routes.test.jsx` pasaba acá y fallaba allá, porque Node 24 rechaza el `AbortSignal` de jsdom en `new Request`. El test usa ahora el de Node y pasa con ambas versiones.
- Fuera de alcance, encontrado al probar: «Borrar usuario» tiene la misma falla y borra a otro (Backlog, De T-026).

## Resultado
- PR: [PR #31](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/31) · Qué cambió: pantallas según el rol, matriz de permisos probada, borrado de propiedades por ADMIN y script para crear un ADMIN local · Pendientes → «Borrar usuario» (Backlog)
