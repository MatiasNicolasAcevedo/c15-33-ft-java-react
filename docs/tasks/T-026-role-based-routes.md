# T-026 · Proteger las pantallas según el rol
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `feat/T-026-role-based-routes` · Depende de: T-017, T-020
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] `/test` ya no existe
- [ ] ADMIN local creado con el script, siguiendo solo la documentación

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
