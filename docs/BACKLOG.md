# Backlog

Única cola del proyecto. Se toma de arriba hacia abajo; qué se puede adelantar o apilar está en [`agents/implementer.md`](agents/implementer.md) §2. Las 👤 son del dueño y no frenan al resto. Próximo ID libre: **T-054**.

## En revisión

- [T-043](tasks/T-043-portfolio-docs.md) · README para quien evalúa, capturas y notas de `v0.2.0` · [PR #50](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/50).
- [T-051](tasks/T-051-java-21.md) · Java 17 → 21 · [PR #57](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/57).
- [T-052](tasks/T-052-jjwt.md) · jjwt 0.11.5 → 0.13.0 · [PR #58](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/58).

## Lista para tomar

| Tarea | Qué resuelve | Depende de |
|---|---|---|
| [T-053](tasks/T-053-rest-test-client.md) | 🧠 Tests del back con `RestTestClient` en lugar de `TestRestTemplate`, marcado para quitar | T-052 |

## Iteración 1 · Usable en local y sin fallas graves

Completa.

**Punto sano para frenar:** se puede registrar, publicar, ver y borrar propiedades en local sin perder datos ni tocar lo ajeno.

## Iteración 2 · Control de calidad en verde y automático

| Tarea | Qué resuelve | Depende de |
|---|---|---|
| [T-014](tasks/T-014-branch-protection.md) | 👤 Proteger la rama principal y exigir los checks | T-010, T-031 |

**Punto sano para frenar:** ningún cambio entra sin tests en verde y las dependencias quedan en su último parche.

## Iteración 3 · Roles, punta a punta y `v0.1.0`

Completa. Solo falta publicar la versión, con T-014 hecha: 👤 el dueño, o un agente si lo pide, con los pasos de [`releases/v0.1.0.md`](releases/v0.1.0.md).

**Punto sano para frenar:** proyecto publicado como `v0.1.0` y presentable.

## Iteración 4 · Lista para portfolio (`v0.2.0`)

Pedida por el dueño el 2026-12-23: que la app se vea terminada, con lo simulado a la vista. Ordenada por impacto para quien la prueba.

Queda T-043: su PR #50 trae todo menos el enlace a la demo, que se agrega al README cuando esté publicada (falta activar GitHub Pages, T-044).

`v0.1.0` se publica sobre el commit que indican [sus notas](releases/v0.1.0.md), anterior a esta iteración: estas tareas no esperan al tag, y sus cambios van en una sección nueva de `CHANGELOG.md`, no en la de `0.1.0`.

**Punto sano para frenar:** un visitante busca, reserva, ve su viaje y edita su perfil, y el README lo muestra.

## Bloqueadas

Nada por ahora.

## Backlog (sin refinar, después de la iteración 4 salvo decisión del dueño)

**De la auditoría de cierre**
- Límite de intentos de login (H-7): necesario si se publica el back (la demo online no lo incluye).
- Subir los umbrales de cobertura a medida que crece (C-3): conviene hacerlo en cada tarea.
- 🧠 Demora de 30 s al cerrar los tests en Windows.
- Revisar `useEffect` sin dependencias (`Forms.jsx`) y los `eslint-disable` de T-005.
- `.claude/settings.json`: negar también pushes con refspec a la rama principal.

**De T-047**
- Una propiedad sin dueño, que la app no crea, da 500 en todo el catálogo: `hostName` no admite que falte.
- El dueño que abre el detalle de su propiedad inactiva pide las fechas ocupadas sin token y recibe 404: no se nota en la pantalla, pero queda en la consola.

**De T-012**
- Quitar la columna `Image.url` y `generateImageUrl`: ya no se leen (cambia el esquema).

**De T-024**
- jsdom 31.3.0 o posterior cuando Vitest corrija el envío de archivos con `FormData` (ver TESTING §3, Infra del front).

**De T-022**
- Descripciones de más de 255 caracteres: el formulario permitía 500, pero la columna guarda 255 y la API daba 500. Volver a 500 cambia el esquema.

**De T-038** (opcionales de su revisión)
- 500 si un ADMIN borra al huésped justo mientras reserva: los datos quedan bien, pero convendría un 401 o un 409.
- 500 al reservar una propiedad sin dueño; la app no las crea.
- `guests` 1.9 se acepta como 1, y un número fuera de rango da 400 sin `errors`.

**De T-046**
- Elegir la portada u ordenar las fotos: hoy las nuevas van siempre al final.
- En la demo online, dos fotos idénticas comparten id: quitar una quita las dos.
- `DELETE img/{id}` permite borrar la última foto de una propiedad; ninguna pantalla lo usa.

**De T-048** (de su revisión)
- El rechazo de nombres con índice en `PropertyController` alcanza también a los ajenos al formulario (`foo[1]`), y `[0]` da un campo vacío (opcional).
- Para Flyway: la clave única de `property.location_id` se llama `UKsn1…` en una base nueva y `UK_sn1…` en una anterior.
- Un `PUT` `x-www-form-urlencoded` con un `%` mal formado da 500 en lugar de 400; ya pasaba antes.

**De T-049**
- Descargar los diálogos (ingreso, registro, filtros) y el menú recién al abrirlos: con ellos se iría de la carga inicial buena parte de `framer-motion` y `@floating-ui`, unos 145 kB sin comprimir.
- Si falla la descarga de una pantalla y se elige «Volver a Inicio», abrirla otra vez da error hasta recargar: React Router guarda la promesa rechazada de `lazy` (opcional de su revisión).
- «0.999» en el filtro de precio se lee como 999 (opcional de su revisión).

**De T-050**
- jjwt 0.13 todavía usa Jackson 2, que queda en el proyecto solo para eso y para springdoc.

**De T-052**
- Un token firmado con la clave del back pero sin `exp` da 500 en lugar de 401; ya pasaba antes. La app siempre lo pone (opcional).

**P1 Actualizar** ([ADR 0002](adr/0002-migration-path.md))
- 🧠 Java 21 → 25
- 🧠 ESLint 9 flat config · 🧠 Vite 8 · 🧠 React 19 · 🧠 Tailwind 4 (evaluar Material Tailwind)
- 🧠 Flyway con baseline y `ddl-auto=validate` (A-5)
- 🧠 Config sin `env.properties` en el classpath: perfil `local` + variables de entorno (S-7)
- 🧠 Spotless/Checkstyle en el back (Q-2)

**P2 Terminar**
- 🧠 DTOs en todas las respuestas (`Image`, `Location`) (A-1)
- 🧠 Permisos con `@AuthenticationPrincipal` en lugar de validar el JWT a mano (A-4)
- 🧠 Paginación + `@EntityGraph` (A-8) · 🧠 Imágenes fuera de la DB (A-9)
- 🧠 Cliente HTTP único (F-4)
- 🧠 Token en cookie `HttpOnly` (S-8, ADR) · 🧠 Panel admin con permisos reales

**P3 Pulir**
- 🧠 Migración gradual a TypeScript (F-7) · 🤖 Limpiar comentarios didácticos y nombres mezclados (Q-3)
- 🧠 `v1.0.0`
- 🧠 Evaluar mover a `client/` + `server/` ([ADR 0004](adr/0004-keep-folder-layout.md))

## Hecho

T-000 a T-010, T-011, T-012, T-013, T-015, T-016, T-017, T-018, T-019, T-020, T-021, T-022, T-023, T-024, T-025, T-026, T-027, T-028, T-029, T-030, T-031, T-032, T-033, T-034, T-035, T-036, T-037, T-038, T-039, T-040, T-041, T-042, T-044, T-045, T-046, T-047, T-048, T-049 y T-050, y la auditoría de cierre ([PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16)). Detalle en [`archive/tasks/`](archive/tasks/2026-10-completed.md) y en cada tarea.
