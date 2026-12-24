# Setup detallado

Complementa el [README](../README.md) (que tiene el paso a paso); acá va solo lo que no entra ahí.

## Variables de configuración

| Nombre | Para qué | Valor local | Obligatoria | Dónde se define en prod |
|---|---|---|---|---|
| `APP_PORT` | Puerto HTTP del back (`application.properties`) | `8080` | no; default `8080` | variable de entorno del servicio |
| `SHOW_SQL` | Muestra en la consola cada consulta SQL | `true` | no; default `false` | no definirla |
| `DB_PORT` | Puerto de MySQL en `localhost` (`application.properties`) | `3306` | sí | variable de entorno |
| `DB_NAME` | Nombre de la base | `clonair` | sí | variable de entorno |
| `DB_USER` | Usuario de la base | `clonair` | sí | variable de entorno / secreto |
| `DB_PASS` | Contraseña de la base | `clonair_local_only` (inventada) | sí | **secreto** del proveedor |
| `SPRING_DATASOURCE_URL` | Sobrescribe la URL JDBC completa (cuando la DB no está en `localhost`, p. ej. en compose) | no se usa en local | no | variable de entorno |
| `VITE_API_URL` | URL base del back para el front (build time) | `http://localhost:8080` | sí, desde T-004 | variable de build del hosting del front |
| `DEMO_BASE` | Carpeta del sitio de la demo online. Se lee del entorno al construirla, no de `.env` | `/demo/` | no; default `/demo/` | no la usa la app; la define el workflow que publica la demo ([`demo-repo/`](demo-repo/README.md)) |
| `JWT_SECRET` | Clave de firma HS256: Base64 de al menos 32 bytes (256 bits); se valida al iniciar | clave pública solo local en `.example` y compose | **sí, sin default en el back** | **secreto** propio del proveedor, generado con `openssl rand -base64 32` |
| `JWT_EXPIRATION` | Duración de tokens en milisegundos | `86400000` (24 h) | no; default `86400000` | variable de entorno |
| `CORS_ALLOWED_ORIGINS` | Orígenes CORS exactos separados por comas, sin comodines | `http://localhost:5173,http://localhost:8081` | no; ausente/vacía rechaza solicitudes entre orígenes | variable de entorno con los orígenes del front propio |

Archivos: `backend/src/main/resources/env.properties` (copia de su `.example`, leído desde el classpath) y `frontend/airbnb_clone/.env`. En compose, las mismas variables están en `docker-compose.yml` → `services.server.environment`.

Si ya tenías un `env.properties` local, agregá `JWT_SECRET`, `JWT_EXPIRATION` y `CORS_ALLOWED_ORIGINS` desde el `.example` actualizado. Sin secreto, con Base64 inválido o con menos de 32 bytes decodificados, el back no arranca: el error identifica `JWT_SECRET` sin imprimir su valor. Compose usa la clave pública del `.example` solo para desarrollo y permite sobrescribir ambas variables desde el entorno. En producción usá un secreto propio; su rotación invalida los tokens anteriores (T-015).

CORS se evalúa antes de la autenticación, incluidos los preflight de endpoints protegidos. La lista admite espacios alrededor de las comas, pero rechaza comodines al iniciar. Vite usa `http://localhost:5173` y el front de compose `http://localhost:8081`; si cambiás host, esquema o puerto, actualizá la lista. En producción definí solo los orígenes exactos de tu front, sin rutas. No se usan cookies para el JWT.

## Health y contrato de errores

`GET /actuator/health` es público: 200 + `{"status":"UP"}` cuando la aplicación y MySQL están disponibles. Solo `health` está expuesto en Actuator; no se muestran componentes ni detalles. Compose y `dev.sh` usan este probe. No se agregan variables por entorno en T-008.

Los errores devuelven `application/problem+json` con `status`, `detail` e `instance`. Un 401 requiere renovar la sesión; un 403 indica permisos insuficientes. Registro: 201 + token; login: 200 + token/role; borrados de propiedad/usuario: 204 sin cuerpo. `seed-demo.sh` acepta 201 o 409 en registro y exige 200 en login.

## Puertos

| Servicio | Puerto | Cómo cambiarlo |
|---|---|---|
| Back | 8080 | `APP_PORT` en `env.properties` (y el mapeo `ports` de compose) |
| Front (dev, Vite) | 5173 | `npm run dev -- --port 5174` |
| Front (contenedor, nginx) | 8081 | `ports` del servicio `client` en `docker-compose.yml` |
| MySQL | 3306 | `DB_PORT=3307 docker compose up -d --wait` + `DB_PORT=3307` en `env.properties` |

## Sin Docker

Con un MySQL 8 propio: crear usuario y base con los valores de `env.properties` (o ajustar el archivo), y seguir el README desde "Levantar el back". `createDatabaseIfNotExist=true` crea la base si el usuario tiene permisos. No probado en la auditoría (⚠️).

## Datos y seed

- No hay seed en la base: `./scripts/seed-demo.sh` crea por API, solo para local, el dueño `demo-owner@clonair.local` (OWNER), el huésped `demo-guest@clonair.local` (USER), los dos con contraseña `Demo1234!`, 12 propiedades con las imágenes de `scripts/demo-images/` y un viaje del huésped a «Casa del lago», 30 días después. Es idempotente: reconoce cada propiedad por su título y solo crea las que faltan, y no agrega otro viaje si el huésped ya tiene uno por delante.
- **ADMIN local:** con la DB de compose y el back levantados, `./scripts/create-admin.sh` crea `demo-admin@clonair.local` / `Demo1234!`. La API no permite registrar un ADMIN: el script lo registra como USER y cambia su rol en la base de compose. Es idempotente y solo habla con `localhost`; no usarlo en un entorno publicado. Después, iniciar sesión en el front y abrir Menu → Panel Admin.
- El esquema lo crea Hibernate (`ddl-auto=update`). **Resetear todo:** `docker compose down -v` (borra el volumen `clonair_db-data`) y volver a levantar.
- Entrar a la base: `docker compose exec db mysql -uclonair -pclonair_local_only clonair`.

## IDE

- **IntelliJ IDEA:** abrir la raíz del repo; importar `backend/pom.xml` como proyecto Maven (SDK 21). Run configuration: `BackApplication` con working directory `backend/`; la config la toma de `src/main/resources/env.properties`. Para el front: `npm run dev` desde la ventana npm o la terminal.
- **VS Code:** Extension Pack for Java + ESLint. `.vscode/settings.json` ya existe.
- `.editorconfig` en la raíz define indentación y finales de línea.

## Debugging

- Back: `./mvnw spring-boot:run -Dspring-boot.run.jvmArguments="-agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=*:5005"` y "Attach to remote JVM" al puerto 5005 (⚠️ no probado). Con `SHOW_SQL=true` en `env.properties` (viene así en el `.example`), la consola muestra cada consulta.
- Front: React DevTools; las llamadas están todas en `src/services/apiRequests.jsx`.
- Logs del harness: `.verify-logs/` (verify) y `.dev-logs/` (dev.sh).

## 🤖 Junie Lite (Free) en Air

**Lite** es la configuración gratuita de **Junie** que se usa mediante el [plugin Air para IntelliJ](https://plugins.jetbrains.com/plugin/33314-air). Air integra agentes; no es un modelo. JetBrains documenta Junie Lite gratuito con una cuenta JetBrains y aclara que las condiciones y los modelos disponibles pueden cambiar. Por eso las tareas usan el nombre **Junie Lite (Free)**, sin depender del modelo interno. Fuente: [anuncio oficial de Air y Junie Lite](https://blog.jetbrains.com/ai/2026/10/air-in-ides-eap/).

Cómo usarlo:

1. Abrir Air en IntelliJ, iniciar sesión con tu cuenta JetBrains y elegir **Junie Lite**. Verificá esa configuración en la sesión: Junie con un modelo de frontera pertenece a 🧠.
2. Abrir un **chat nuevo** para cada tarea o revisión. Para retomar la misma tarea en otro chat, primero guardar el checkpoint de `docs/agents/session.md` → Gestión de contexto; conservar rama y PR.
3. Junie documenta la lectura de `AGENTS.md`. El puntero `.junie/guidelines.md` del repo usa el formato heredado; `.aiassistant/rules/agents.md` sirve para AI Assistant si también lo usás, no define la configuración de Air. Fuente: [instrucciones y orden de búsqueda de Junie](https://junie.jetbrains.com/docs/guidelines-and-memory.html).
4. Habilitar las herramientas necesarias para editar y ejecutar comandos del proyecto (`verify.sh`, `mvnw`, `npm`, `git`). Comprobar qué herramientas ofrece la instalación; no asumir ausencia de terminal, `gh` o MCP por ser Lite.
5. Frase de arranque: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` para T-NNN». La tarea debe estar asignada a **🤖 Lite**; no saltear una tarea 🧠 anterior.
6. **PR:** si dispone de `gh` o una integración de GitHub, usarla según el protocolo. Si no, crear la rama, commit y push; dejar al dueño el link `https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/compare/main...<rama>?expand=1`, título y cuerpo listos para abrir el PR en **draft**.

**Opcional:** desde 2026-12-22 las tareas las ejecutan agentes en la nube. Esta sección queda por si querés volver a usar Junie.

## 🧠 Modelo de frontera — GPT-6.1 Sol / Claude Opus 5.5

- Elegí, por ejemplo, **GPT-6.1 Sol** en Codex o **Claude Opus 5.5** en Claude Code / un agente compatible. La categoría la define el modelo elegido, no la aplicación. Son ejemplos aceptados para las tareas 🧠; no es obligatorio usar Claude Code.
- Arranque común: «Leé `AGENTS.md` y seguí `docs/agents/implementer.md` para T-NNN». Claude Code tiene además el puntero `CLAUDE.md` → `AGENTS.md` y permisos propios en `.claude/settings.json`; esos permisos no se trasladan automáticamente a otros agentes.
- Comprobá si hay `gh` o integración de GitHub. El protocolo contempla el traspaso al dueño si no los hay; para mergear hacen falta la revisión independiente aprobada y los checks en verde (ver `CONTRIBUTING.md` §5).
- Sesión nueva para otra tarea o revisión. Durante **la misma tarea larga**, persistí las notas y compactá si la interfaz lo permite; después retomá el mismo ID, rama y PR. En **Codex CLI**, `/compact` resume el chat; comprobá su disponibilidad en otras interfaces. Fuente: [comandos oficiales de Codex](https://learn.chatgpt.com/docs/developer-commands?surface=cli). El procedimiento completo y el prompt de retoma están en `docs/agents/session.md` → Gestión de contexto.
- Si corre en un contenedor con proxy (como la auditoría): Docker Hub puede devolver 429 (usar el mirror `mirror.gcr.io` en el daemon) y los `docker build` no confían en el CA del proxy (ver `docs/audits/2026-10-10-initial.md` → Verificación).

## Docker en la nube

Probado el 2026-12-22 en la nube de Claude Code. Son ajustes del entorno: **no** se commitean.

| Síntoma | Qué hacer |
|---|---|
| `docker` no responde | iniciar `dockerd` en segundo plano |
| Docker Hub da 429 | mirror `https://mirror.gcr.io` en `/etc/docker/daemon.json` y reiniciar `dockerd` |
| Maven da 429 al descargar el propio Maven (`verify.sh`: «Maven no llegó a correr los tests») | `export MVNW_REPOURL=https://maven-central.storage.googleapis.com/maven2`; `settings.xml` no cubre esta descarga |
| Maven da 429 al descargar dependencias | mirror de `central` a `https://maven-central.storage.googleapis.com/maven2` en `~/.m2/settings.xml` |
| `client version 1.32 is too old` en los tests | Testcontainers anterior a 1.21.4: incorporar T-010 |
| `docker build` con `PKIX path building failed` | la imagen no conoce el certificado del proxy: agregarlo en una **copia descartable** del repo, sin desactivar la validación TLS; o usar `./scripts/dev.sh`, que no construye imágenes |

## Prompt de inicio y contexto de nube

```text
Leé AGENTS.md y seguí docs/agents/implementer.md con la primera tarea disponible de docs/BACKLOG.md.
Al terminar, abrí el PR y pedí su revisión en una sesión nueva. Mergealo solo con esa revisión aprobada y los checks en verde.
```

Si el entorno asigna una rama y rechaza el nombre de la tarea, usá la asignada y anotala en la tarea y en el PR.
