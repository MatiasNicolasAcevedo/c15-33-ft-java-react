# Backlog

Única cola del proyecto. Se toma de arriba hacia abajo; qué se puede adelantar o apilar está en [`agents/implementer.md`](agents/implementer.md) §2. Las 👤 son del dueño y no frenan al resto. Próximo ID libre: **T-035**.

## En revisión

- [T-028](tasks/T-028-release-v0-1-0.md) · Preparar la versión `v0.1.0` · [PR #37](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/37)

## Iteración 1 · Usable en local y sin fallas graves

Completa. Solo falta el cambio de nombre de la rama (T-031, abajo).

**Punto sano para frenar:** se puede registrar, publicar, ver y borrar propiedades en local sin perder datos ni tocar lo ajeno.

## Iteración 2 · Control de calidad en verde y automático

| Tarea | Qué resuelve | Depende de |
|---|---|---|
| [T-014](tasks/T-014-branch-protection.md) | 👤 Proteger la rama principal y exigir los checks | T-010, T-031 |

**Punto sano para frenar:** ningún cambio entra sin tests en verde y las dependencias quedan en su último parche.

## Iteración 3 · Roles, punta a punta y `v0.1.0`

T-028 está en revisión. Después queda publicar la versión: 👤 el dueño, o un agente si lo pide, con los pasos de [`releases/v0.1.0.md`](releases/v0.1.0.md).

**Punto sano para frenar:** proyecto publicado como `v0.1.0` y presentable.

## Bloqueadas

- [T-031](tasks/T-031-rename-default-branch.md) · 👤 La rama principal pasa a llamarse `main` · [PR #17](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/17) mergeado; falta que el dueño cambie el nombre en GitHub.

## Backlog (sin refinar, después de `v0.1.0` salvo decisión del dueño)

**De T-028**
- El detalle muestra la categoría y el ambiente como los nombra la API («HOUSE», «BEACH»), y no muestra los servicios ni la ciudad.
- La pestaña del navegador dice «Airbnb Clone» y pide un ícono `/vite.svg` que no existe.
- Quitar `react-date-range` y `date-fns`: el front no las usa.

**De T-026**
- El panel de ADMIN no avisa cuando falla la carga de usuarios o de propiedades: la lista queda vacía.
- En el listado de propiedades del panel, «Cancelar» y «Confirmar» solo cierran: alcanza con un «Cerrar».
- El campo «Buscar» del panel no tiene la etiqueta asociada.

**De la auditoría de cierre**
- Las fotos de una propiedad inactiva siguen siendo públicas para quien conozca su id (T-019).
- Límite de intentos de login (H-7): necesario antes de una demo pública.
- Subir los umbrales de cobertura a medida que crece (C-3): conviene hacerlo en cada tarea.
- 🧠 `.gitattributes` con LF para scripts y `backend/mvnw` (el build falla con CRLF en Windows).
- 🧠 Demora de 30 s al cerrar los tests en Windows.
- Default `8080` para `APP_PORT` (X-2).
- Revisar `useEffect` sin dependencias (`Forms.jsx`) y los `eslint-disable` de T-005.
- `.claude/settings.json`: negar también pushes con refspec a la rama principal.

**De T-034**
- Para escribir en el filtro un precio mínimo mayor que 1000 hay que subir antes el máximo.
- Un `services` en la URL que es JSON válido pero no un objeto, como `["WIFI"]`, deja la lista vacía.

**De T-012**
- Quitar la columna `Image.url` y `generateImageUrl`: ya no se leen (cambia el esquema).
- Guardar el orden de las fotos: la primera del catálogo no es necesariamente la primera que se subió.

**De T-011**
- La búsqueda, los filtros y las subcategorías dicen que no hay alojamientos cuando la API falla: mostrar el error y «Reintentar», como en la home.

**De la revisión de T-012** (fallas anteriores a ese PR)
- Al abrir un detalle desde una lista desplazada, la página conserva el desplazamiento.

**De T-024**
- jsdom 31.3.0 o posterior cuando Vitest corrija el envío de archivos con `FormData` (ver TESTING §3, Infra del front).

**De la revisión de T-021**
- «Propiedades» no distingue las inactivas de las activas hasta abrir el detalle.

**De T-022**
- Descripciones de más de 255 caracteres: el formulario permitía 500, pero la columna guarda 255 y la API daba 500. Volver a 500 cambia el esquema.
- Mostrar en los formularios qué campo rechazó la API (`errors` en la respuesta), en lugar de un texto general.

**De T-027**
- Personalizar el título de la pestaña por pantalla y agregar un enlace «Saltar al contenido».
- La cuenta llama «Segundo nombre» al apellido.
- Medir el panel de ADMIN con axe: no estaba entre las pantallas de la tarea.

**De T-030**
- Agregar o quitar una sola foto: hoy, elegir fotos nuevas reemplaza todas las que había.
- El alta no pide la ciudad y guarda siempre «ciudad» (`PropertyRegister.jsx`); al editar sí se puede corregir.
- Corregir «Parilla» → «Parrilla» en `components/property/propertyOptions.js`.
- Test: editar con una foto válida junto a una inválida.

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
- 🤖 Reactivar `PUT /v1/api/user/{id}` y volver a hacer editable «Información personal» (T-028 la dejó de solo lectura)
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

T-000 a T-010, T-011, T-012, T-013, T-015, T-016, T-017, T-018, T-019, T-020, T-021, T-022, T-023, T-024, T-025, T-026, T-027, T-029, T-030, T-032, T-033 y T-034, y la auditoría de cierre ([PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16)). Detalle en [`archive/tasks/`](archive/tasks/2026-10-completed.md) y en cada tarea.
