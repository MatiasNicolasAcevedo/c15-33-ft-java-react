# Backlog

Única cola del proyecto. Se toma de arriba hacia abajo; qué se puede adelantar o apilar está en [`agents/implementer.md`](agents/implementer.md) §2. Las 👤 son del dueño y no frenan al resto. Próximo ID libre: **T-045**.

## En revisión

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
- Las fotos de una propiedad inactiva siguen siendo públicas para quien conozca su id (T-019).
- Límite de intentos de login (H-7): necesario si se publica el back (la demo online no lo incluye).
- Subir los umbrales de cobertura a medida que crece (C-3): conviene hacerlo en cada tarea.
- 🧠 `.gitattributes` con LF para scripts y `backend/mvnw` (el build falla con CRLF en Windows).
- 🧠 Demora de 30 s al cerrar los tests en Windows.
- Default `8080` para `APP_PORT` (X-2).
- Revisar `useEffect` sin dependencias (`Forms.jsx`) y los `eslint-disable` de T-005.
- `.claude/settings.json`: negar también pushes con refspec a la rama principal.

**De T-044** (opcionales de su revisión)
- Comprobar en `demo.yml` que el build normal no contiene la demo: hoy es un `grep` a mano.
- Versión en la `STORAGE_KEY` de `demoApi.js`: si cambia la forma de los datos, quien vuelve ve un error hasta tocar «Reiniciar datos».
- La banda de la demo se carga aparte y puede mover la página al aparecer.
- Al abrir por URL otra pantalla en la misma pestaña, el detalle puede aparecer desplazado (`ScrollRestoration`); sin confirmar en `main`.

**De T-042**
- `POST property` no devuelve la propiedad creada: con su id, el alta podría llevar al detalle.
- El menú dice «Registrar una Propiedad» y la pantalla, «Publicar una propiedad»; en «Cuenta», «Huesped» va con tilde.

**De T-041**
- El buscador dice «1 adultos» y «1 habitaciones».
- Un filtro escrito a mano en la URL, como `?minValue=abc`, muestra «Desde $NaN».
- Quitar `getImageUrlById` de `apiRequests.jsx`: nadie la usa.

**De T-037**
- `dev.sh`: cortarlo mientras espera al back no lo termina; sigue y puede correr el seed a la vez que otra instancia, que duplica propiedades.
- El selector de país usa nombres en inglés (`countries-list`): «Brazil» o «Spain» se ven así en las tarjetas y el detalle. El buscador ya los traduce con `countryLabel` (`components/countries/countryNames.js`).

**De T-034**
- Para escribir en el filtro un precio mínimo mayor que 1000 hay que subir antes el máximo.
- Un `services` en la URL que es JSON válido pero no un objeto, como `["WIFI"]`, deja la lista vacía.

**De T-012**
- Quitar la columna `Image.url` y `generateImageUrl`: ya no se leen (cambia el esquema).

**De T-024**
- jsdom 31.3.0 o posterior cuando Vitest corrija el envío de archivos con `FormData` (ver TESTING §3, Infra del front).

**De T-022**
- Descripciones de más de 255 caracteres: el formulario permitía 500, pero la columna guarda 255 y la API daba 500. Volver a 500 cambia el esquema.
- Mostrar en los formularios qué campo rechazó la API (`errors` en la respuesta), en lugar de un texto general. El perfil ya lo hace (T-040); faltan registro, alta y edición de propiedades.

**De T-038** (opcionales de su revisión)
- 500 si un ADMIN borra al huésped justo mientras reserva: los datos quedan bien, pero convendría un 401 o un 409.
- 500 al reservar una propiedad sin dueño; la app no las crea.
- `guests` 1.9 se acepta como 1, y un número fuera de rango da 400 sin `errors`.

**De T-040**
- El registro pide un teléfono a los propietarios, pero la API no lo guarda: hay que cargarlo después en el perfil.

**De T-030**
- Agregar o quitar una sola foto: hoy, elegir fotos nuevas reemplaza todas las que había.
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

T-000 a T-010, T-011, T-012, T-013, T-015, T-016, T-017, T-018, T-019, T-020, T-021, T-022, T-023, T-024, T-025, T-026, T-027, T-028, T-029, T-030, T-031, T-032, T-033, T-034, T-035, T-036, T-037, T-038, T-039, T-040, T-041, T-042 y T-044, y la auditoría de cierre ([PR #16](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/16)). Detalle en [`archive/tasks/`](archive/tasks/2026-10-completed.md) y en cada tarea.
