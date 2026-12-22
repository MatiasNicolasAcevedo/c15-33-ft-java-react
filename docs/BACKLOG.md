# Backlog

Única cola del proyecto. Se toma de arriba hacia abajo; qué se puede adelantar o apilar está en [`agents/implementer.md`](agents/implementer.md) §2. Las 👤 son del dueño y no frenan al resto. Próximo ID libre: **T-032**.

## En revisión

- [T-031](tasks/T-031-rename-default-branch.md) · La rama principal pasa a llamarse `main` · [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17).
- [T-017](tasks/T-017-property-delete-cascade.md) · Borrar una propiedad elimina la cuenta del dueño · [PR #18](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/18), apilado sobre #17: **se mergea después de #17**.
- [T-018](tasks/T-018-image-ownership.md) · Cualquier usuario pisa o borra imágenes ajenas · [PR #19](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/19), apilado sobre #18: **se mergea después de #18**.
- [T-019](tasks/T-019-public-data-exposure.md) · Mails y perfiles expuestos; propiedades inactivas visibles · [PR #20](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/20), apilado sobre #19: **se mergea después de #19**.
- [T-012](tasks/T-012-image-contract.md) · La home se rompe con una propiedad; las fotos no se ven · [PR #21](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/21), apilado sobre #20: **se mergea después de #20**.
- [T-011](tasks/T-011-home-error-state.md) · La home cae si la API falla · [PR #22](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/22), apilado sobre #21: **se mergea después de #21**.
- [T-020](tasks/T-020-form-feedback-session.md) · Éxitos falsos, login sin mensaje y sesión que se pierde · [PR #23](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/23), apilado sobre #22: **se mergea después de #22**.
- [T-022](tasks/T-022-request-validation.md) · La API acepta datos vacíos o negativos · [PR #27](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/27), apilado sobre #23: **se mergea después de #23, #24, #25 y el de T-021**.

## Iteración 1 · Usable en local y sin fallas graves

| Tarea | Qué resuelve | Depende de |
|---|---|---|
| [T-021](tasks/T-021-detail-and-my-properties.md) | Detalle por enlace y «Propiedades» vacío | T-012 |
| [T-029](tasks/T-029-owner-delete-property.md) | El dueño no puede borrar desde la app | T-017, T-021 |

**Punto sano para frenar:** se puede registrar, publicar, ver y borrar propiedades en local sin perder datos ni tocar lo ajeno.

## Iteración 2 · Control de calidad en verde y automático

| Tarea | Qué resuelve | Depende de |
|---|---|---|
| [T-014](tasks/T-014-branch-protection.md) | 👤 Proteger la rama principal y exigir los checks | T-010, T-031 |
| [T-023](tasks/T-023-npm-safe-updates.md) | Dependencias del front sin cambios mayores | T-010, T-031 |
| [T-025](tasks/T-025-spring-boot-patch.md) | Parche de Spring Boot y Tomcat | T-010, T-031 |

**Punto sano para frenar:** ningún cambio entra sin tests en verde y las dependencias quedan en su último parche.

## Iteración 3 · Roles, punta a punta y `v0.1.0`

| Tarea | Qué resuelve | Depende de |
|---|---|---|
| [T-026](tasks/T-026-role-based-routes.md) | Pantallas según el rol y matriz de permisos | T-017, T-020 |
| [T-030](tasks/T-030-owner-edit-property.md) | Editar una propiedad no guarda nada | T-012, T-018, T-021, T-022 |
| [T-013](tasks/T-013-e2e-infra.md) | Pruebas de punta a punta en celular y escritorio | T-010, T-011, T-012, T-020, T-021, T-029 |
| [T-024](tasks/T-024-major-frontend-updates.md) | React Router y Vitest sin fallas conocidas | T-023, T-013 |
| [T-027](tasks/T-027-accessibility-mobile.md) | Accesibilidad y celular | T-011, T-020, T-021 |
| [T-028](tasks/T-028-release-v0-1-0.md) | README, datos de demo y versión publicada | todas |

**Punto sano para frenar:** proyecto publicado como `v0.1.0` y presentable.

## Bloqueadas

Ninguna.

## Backlog (sin refinar, después de `v0.1.0` salvo decisión del dueño)

**De la auditoría de cierre**
- Las fotos de una propiedad inactiva siguen siendo públicas para quien conozca su id (T-019).
- Límite de intentos de login (H-7): necesario antes de una demo pública.
- Subir los umbrales de cobertura a medida que crece (C-3): conviene hacerlo en cada tarea.
- 🧠 `.gitattributes` con LF para scripts y `backend/mvnw` (el build falla con CRLF en Windows).
- 🧠 Demora de 30 s al cerrar los tests en Windows.
- Default `8080` para `APP_PORT` (X-2).
- Revisar `useEffect` sin dependencias (`Forms.jsx`) y los `eslint-disable` de T-005.
- `.claude/settings.json`: negar también pushes con refspec a la rama principal.

**De T-012**
- Quitar la columna `Image.url` y `generateImageUrl`: ya no se leen (cambia el esquema).
- Guardar el orden de las fotos: la primera del catálogo no es necesariamente la primera que se subió.

**De T-011**
- La búsqueda, los filtros y las subcategorías dicen que no hay alojamientos cuando la API falla: mostrar el error y «Reintentar», como en la home.

**De la revisión de T-012** (fallas anteriores a ese PR)
- Filtrar por un servicio nunca da resultados: `FilteredFilters.jsx:41` lee `property.services` y la API no lo devuelve.
- Al abrir un detalle desde una lista desplazada, la página conserva el desplazamiento.

**De T-022**
- Descripciones de más de 255 caracteres: el formulario permitía 500, pero la columna guarda 255 y la API daba 500. Volver a 500 cambia el esquema.
- Mostrar en los formularios qué campo rechazó la API (`errors` en la respuesta), en lugar de un texto general.

**P1 Actualizar** ([ADR 0002](adr/0002-migration-path.md))
- 🧠 Spring Boot 3.2 → 3.5.x · 🧠 Java 17 → 21 · 🧠 Boot 3.5 → 4.x con OpenRewrite · 🧠 jjwt 0.11 → 0.13 (propiedad `jjwt.version`)
- 🧠 ESLint 9 flat config · 🧠 Vite 8 · 🧠 React 19 · 🧠 Tailwind 4 (evaluar Material Tailwind)
- 🧠 Flyway con baseline y `ddl-auto=validate` (A-5)
- 🤖 Quitar `swagger-models` explícito (D-2) · 🤖 Borrar restos WAR (`ServletInitializer`, `webapp/META-INF/context.xml`) (A-11)
- 🤖 Logger SLF4J en lugar de `System.out` (A-10) · 🤖 `show-sql` solo en local; propiedades Hikari reales (A-6, A-7)
- 🧠 Config sin `env.properties` en el classpath: perfil `local` + variables de entorno (S-7)
- 🧠 Spotless/Checkstyle en el back (Q-2) · 🤖 `engines` en `package.json` (V-2)

**P2 Terminar**
- 🧠 Spec y tareas de reservas (`docs/specs/reservations.md`) + "mis viajes" reales
- 🤖 Reactivar `PUT /v1/api/user/{id}` (edición de perfil) tras T-003/T-008
- 🧠 DTOs en todas las respuestas (`Image`, `Location`) (A-1)
- 🧠 Permisos con `@AuthenticationPrincipal` en lugar de validar el JWT a mano (A-4)
- 🧠 Paginación + `@EntityGraph` (A-8) · 🧠 Imágenes fuera de la DB (A-9)
- 🧠 Cliente HTTP único (F-4)
- 🧠 Token en cookie `HttpOnly` (S-8, ADR) · 🧠 Panel admin con permisos reales

**P3 Pulir**
- 🤖 Code splitting por ruta (F-6)
- 🧠 Migración gradual a TypeScript (F-7) · 🤖 Limpiar comentarios didácticos y nombres mezclados (Q-3)
- 🧠 Demo online · 🧠 `v1.0.0`
- 🧠 Evaluar mover a `client/` + `server/` ([ADR 0004](adr/0004-keep-folder-layout.md))

## Hecho

T-000 a T-010, T-015 y T-016, y la auditoría de cierre ([PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16)). Detalle en [`archive/tasks/`](archive/tasks/2026-10-completed.md) y en cada tarea.
