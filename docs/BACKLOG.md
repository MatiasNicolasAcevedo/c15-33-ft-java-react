# Backlog

Única cola del proyecto. Se toma de arriba hacia abajo; qué se puede adelantar o apilar está en [`agents/implementer.md`](agents/implementer.md) §2. Las 👤 son del dueño y no frenan al resto. Próximo ID libre: **T-048**.

## En revisión

- [T-047](tasks/T-047-backend-cleanup.md) · Limpiar restos y registros del back · [PR #53](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/53).
- [T-043](tasks/T-043-portfolio-docs.md) · README para quien evalúa, capturas y notas de `v0.2.0` · [PR #50](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/50).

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

**De T-045** (opcionales de su revisión)
- Al volver a escribir en la misma pestaña una dirección ya visitada, el detalle recupera la posición de aquella visita (`Root.jsx`).
- Pegar «99.90» en el filtro de precio queda en 9990 (`Filters.jsx`).

**De T-042**
- `POST property` no devuelve la propiedad creada: con su id, el alta podría llevar al detalle.

**De T-012**
- Quitar la columna `Image.url` y `generateImageUrl`: ya no se leen (cambia el esquema).

**De T-024**
- jsdom 31.3.0 o posterior cuando Vitest corrija el envío de archivos con `FormData` (ver TESTING §3, Infra del front).

**De T-022**
- Descripciones de más de 255 caracteres: el formulario permitía 500, pero la columna guarda 255 y la API daba 500. Volver a 500 cambia el esquema.
- Mostrar en los formularios qué campo rechazó la API (`errors` en la respuesta), en lugar de un texto general. El perfil ya lo hace (T-040); faltan registro, alta y edición de propiedades.

**De T-040**
- El registro pide un teléfono a los propietarios, pero la API no lo guarda: hay que cargarlo después en el perfil.

**De T-030**
- Agregar o quitar una sola foto: hoy, elegir fotos nuevas reemplaza todas las que había.
- Test: editar con una foto válida junto a una inválida.

**P1 Actualizar** ([ADR 0002](adr/0002-migration-path.md))
- 🧠 Spring Boot 3.2 → 3.5.x · 🧠 Java 17 → 21 · 🧠 Boot 3.5 → 4.x con OpenRewrite · 🧠 jjwt 0.11 → 0.13 (propiedad `jjwt.version`)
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
- 🤖 Code splitting por ruta (F-6)
- 🧠 Migración gradual a TypeScript (F-7) · 🤖 Limpiar comentarios didácticos y nombres mezclados (Q-3)
- 🧠 `v1.0.0`
- 🧠 Evaluar mover a `client/` + `server/` ([ADR 0004](adr/0004-keep-folder-layout.md))

## Hecho

T-000 a T-010, T-011, T-012, T-013, T-015, T-016, T-017, T-018, T-019, T-020, T-021, T-022, T-023, T-024, T-025, T-026, T-027, T-028, T-029, T-030, T-031, T-032, T-033, T-034, T-035, T-036, T-037, T-038, T-039, T-040, T-041, T-042, T-044 y T-045, y la auditoría de cierre ([PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16)). Detalle en [`archive/tasks/`](archive/tasks/2026-10-completed.md) y en cada tarea.
