<h1 align="center">🏡 Clonair · Clon de Airbnb</h1>

<p align="center">Buscar un alojamiento, reservarlo y publicar el propio: una API con Spring Boot y una app con React.<br>Proyecto de portfolio, sin fines comerciales ni relación con Airbnb.</p>

<p align="center">
  <a href="https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/workflows/ci.yml?query=branch%3Amain"><img alt="CI" src="https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-green"></a>
  <img alt="Java" src="https://img.shields.io/badge/Java-21-blue">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-4.2-6DB33F">
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB">
</p>

<p align="center">
  <img src="docs/images/booking.gif" alt="Recorrido de una reserva: catálogo, detalle de «Casa frente al mar», fechas con el total, confirmación y «Mis viajes»" width="720">
</p>

<p align="center">
  <a href="https://matiasnicolasacevedo.github.io/clonair-demo/"><b>Probar la demo online</b></a> ·
  <a href="#levantar-el-proyecto-en-local">Levantarlo en local</a> ·
  <a href="docs/ARCHITECTURE.md">Arquitectura</a> ·
  <a href="#capturas">Capturas</a> ·
  <a href="https://youtu.be/30RxYVl8nh8">Video de la versión de 2023</a>
</p>

## Qué se puede hacer

- **Visitante:** buscar por país y huéspedes, filtrar por tipo, ambiente, precio y servicios, y compartir el enlace de cada alojamiento.
- **Huésped:** reservar fechas libres, ver sus viajes y cancelarlos, y editar su perfil.
- **Propietario:** publicar, editar y borrar propiedades, con sus fotos en el orden que elija.
- **Administrador:** borrar usuarios y propiedades. Nadie se puede registrar con este rol: en local se crea con `./scripts/create-admin.sh`.

## Qué demuestra

| Decisión | Dónde se ve |
|---|---|
| **Los permisos los decide la API**, por rol y por dueño. Un test recorre todos los endpoints con cada rol y falla si aparece uno sin regla. | [matriz](docs/ARCHITECTURE.md#matriz-de-permisos) · [`SecurityConfig`](backend/src/main/java/com/clonair/back/security/config/SecurityConfig.java) · [test](backend/src/test/java/com/clonair/back/security/PermissionMatrixIntegrationTest.java) |
| **Dos personas no pueden reservar las mismas fechas.** La reserva bloquea la fila de la propiedad antes de buscar choques; un test manda dos pedidos a la vez y solo uno se confirma. | [spec](docs/specs/reservations.md) · [`ReservationServiceImp`](backend/src/main/java/com/clonair/back/reservation/ReservationServiceImp.java) · [test](backend/src/test/java/com/clonair/back/reservation/ReservationIntegrationTest.java) |
| **Los tests del back usan MySQL**, la misma base que la app, en un contenedor que se crea y se borra solo. | [ADR 0001](docs/adr/0001-testcontainers-mysql.md) · [configuración](backend/src/test/java/com/clonair/back/TestcontainersConfiguration.java) |
| **Cada PR prueba la app entera** en Chromium, Firefox y WebKit (el motor de Safari), a 1280 y 375 px de ancho, además de los tests del back y del front. | [CI](.github/workflows/ci.yml) · [recorridos](e2e/tests) |
| **La accesibilidad se comprueba sola:** axe revisa las pantallas principales (WCAG 2.1 A y AA) y una falla seria corta la CI. | [test](e2e/tests/accessibility.spec.ts) · [T-027](docs/tasks/T-027-accessibility-mobile.md) |
| **Los errores de la API tienen un solo formato** (`application/problem+json`), dicen qué campo está mal y no exponen detalles internos. | [`GlobalExceptionHandler`](backend/src/main/java/com/clonair/back/common/error/GlobalExceptionHandler.java) · [test](backend/src/test/java/com/clonair/back/common/error/ErrorHandlingIntegrationTest.java) |

Las decisiones de arquitectura, con sus alternativas, están en [`docs/adr/`](docs/adr).

## Qué está simulado

- **La API de la [demo online](https://matiasnicolasacevedo.github.io/clonair-demo/).** La demo es solo la app React: los datos y las respuestas de la API se simulan en tu navegador y no salen de ahí. Se entra en un clic como huésped, anfitrión o administrador. Para usar el back real hay que [levantar el proyecto en local](#levantar-el-proyecto-en-local).
- **El pago.** Las fechas, la disponibilidad, los permisos y las cancelaciones los controla la API, pero no se cobra nada ni se piden datos de pago. La app lo avisa antes de confirmar.
- **El catálogo.** Las 12 propiedades, sus precios y los usuarios de demo son de prueba, y las imágenes son ilustraciones hechas para este proyecto.

Lo que falta está en el [backlog](docs/BACKLOG.md).

## Quién hizo qué

**2023 · El equipo.** Seis personas hicieron la primera versión en 5 semanas, durante la simulación laboral de [No Country](https://www.nocountry.tech/) (equipo c15-33-ft-java-react): el modelo, la API, las pantallas y el login.

| Persona | Rol | LinkedIn |
|---|---|---|
| Mateo Jeremías Pinto | Team Lead | [perfil](https://www.linkedin.com/in/mateo-jeremias-pg/) |
| Tomas Augusto Bran | Frontend | [perfil](https://www.linkedin.com/in/tomas-augusto-bran-70745616a/) |
| Leandro Rossi | Frontend | [perfil](https://www.linkedin.com/in/leandro-rossi-a964a020/) |
| Brayan Sanchez | Frontend | [perfil](https://www.linkedin.com/in/brayan-sanchez-2355b1199/) |
| Francisco Ziegler | Backend | [perfil](https://www.linkedin.com/in/franciscoziegler/) |
| Matias Nicolas Acevedo | Backend | [perfil](https://www.linkedin.com/in/matias-nicolas-acevedo/) |

**2026 · La retoma.** Matias Nicolas Acevedo retomó el proyecto con agentes de IA, sobre todo Claude. Matias fijó el objetivo y tomó las decisiones de producto; los agentes escribieron casi todo el código, los tests y la documentación de esta etapa. Los cambios entraron por [PR](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pulls?q=is%3Apr+is%3Aclosed) y, en la etapa final, otro agente revisó cada uno en una sesión nueva. La retoma corrigió [las fallas graves que encontró la auditoría](docs/audits/2026-12-22-closeout.md) y agregó las reservas, los permisos por pantalla, los tests, la CI y los contenedores.

## Capturas

La app con los datos de `./scripts/seed-demo.sh`.

**Catálogo**

<img src="docs/images/home.webp" alt="Catálogo con las propiedades de demo, la barra de ambientes y el buscador" width="720">

**Reservar**

<img src="docs/images/reserve.webp" alt="Detalle de «Casa frente al mar» con las fechas elegidas, el total por cuatro noches y el aviso de que no se cobra nada" width="720">

**Mis viajes**

<img src="docs/images/trips.webp" alt="«Mis viajes» con dos viajes próximos, su total y el botón para cancelar cada uno" width="720">

**Propiedades del dueño**

<img src="docs/images/owner-properties.webp" alt="Propiedades del dueño de demo, con los botones Editar y Eliminar en cada una" width="720">

**En el celular**

<p>
  <img src="docs/images/home-mobile.webp" alt="Catálogo en un celular" width="230">
  <img src="docs/images/reserve-mobile.webp" alt="Reserva en un celular, con fechas, huéspedes y total" width="230">
  <img src="docs/images/trips-mobile.webp" alt="«Mis viajes» en un celular" width="230">
</p>

**API en Swagger**

<img src="docs/images/swagger.webp" alt="Endpoints de propiedades e imágenes en Swagger" width="720">

## Stack

| Parte | Tecnologías |
|---|---|
| Back (`backend/`) | Java 21 · Spring Boot 4.2.1 (Web, Data JPA, Security) · JWT (jjwt 0.13.0) · MySQL 8.4 · springdoc-openapi 3.3 · Maven Wrapper |
| Front (`frontend/airbnb_clone/`) | React 18.2 · Vite 6 · React Router 7 · Tailwind CSS 3 + Material Tailwind · JavaScript |
| Infra local | Docker Compose (MySQL + back + front con nginx) |

Arquitectura, modelo de datos y endpoints: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Levantar el proyecto en local

### Prerrequisitos

| Herramienta | Versión | Cómo comprobarla | Cómo instalarla |
|---|---|---|---|
| Git | cualquiera reciente | `git --version` | https://git-scm.com/downloads |
| Docker + Compose v2 | Docker 24+ | `docker compose version` | https://docs.docker.com/get-docker/ |
| JDK (solo opción B) | 21 o posterior | `java -version` | SDKMAN: `sdk env install` en `backend/` (usa `backend/.sdkmanrc`) |
| Node.js (solo opción B) | 24 LTS, desde 24.15 (también 22, desde 22.22.2) | `node -v` | nvm: `nvm install` en `frontend/airbnb_clone/` (usa `.nvmrc`) |

> Para la **opción A** alcanza con Git y Docker. `sdk env install` y `nvm install` no se probaron: el entorno de prueba no tiene SDKMAN ni nvm.

### Configurar variables de entorno

Cada parte tiene un archivo de ejemplo commiteado. **Los valores sirven tal cual para local**: copialos sin editar. Los archivos reales están en `.gitignore`.

| Archivo de ejemplo | Copiar a | Quién lo lee | Qué contiene |
|---|---|---|---|
| `backend/src/main/resources/env.properties.example` | `backend/src/main/resources/env.properties` | Spring Boot (`spring.config.import`, desde el classpath) | puerto del back, conexión a MySQL, JWT (clave solo local, duración 24 h) y orígenes CORS |
| `frontend/airbnb_clone/.env.example` | `frontend/airbnb_clone/.env` | Vite (`VITE_*`) | URL del back |

Desde la raíz del repo:

```bash
cp backend/src/main/resources/env.properties.example backend/src/main/resources/env.properties
```

```bash
cp frontend/airbnb_clone/.env.example frontend/airbnb_clone/.env
```

> ⚠️ El archivo del back va en `src/main/resources/`: en `backend/env.properties` **no** se lee.
> Si ya tenías un `env.properties`, agregá las variables JWT y `CORS_ALLOWED_ORIGINS` del `.example` actualizado. El back requiere `JWT_SECRET` en Base64 con al menos 32 bytes decodificados; `JWT_EXPIRATION` es opcional y vale `86400000` ms (24 h) por defecto.
> Para el front local, `CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:8081`. Si cambiás el host o puerto del front, actualizá esa lista de orígenes exactos (sin comodines); ausente/vacía rechaza solicitudes entre orígenes.
> **Producción:** definir en el proveedor las variables `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET` (clave propia generada con `openssl rand -base64 32`, nunca la pública del `.example`), `CORS_ALLOWED_ORIGINS` (orígenes exactos del front propio) y, opcionalmente, `APP_PORT` (8080 si falta), `JWT_EXPIRATION` (y `SPRING_DATASOURCE_URL` si la DB no está en `localhost`). Detalle de cada variable en [`docs/SETUP.md`](docs/SETUP.md).

### Opción A · Todo en contenedores (la más simple)

1. Clonar y entrar al repo:

```bash
git clone https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react.git
```

```bash
cd c15-33-ft-java-react
```

2. Copiar los `.example` (bloques de arriba).
3. Construir y levantar DB + back + front (la primera vez tarda unos minutos):

```bash
docker compose --profile app up -d --build --wait
```

**Resultado esperado:** `Container clonair-db-1 Healthy`, `Container clonair-server-1 Healthy`, `Container clonair-client-1 Healthy`.

4. Crear los dos usuarios (dueño y huésped), las 12 propiedades de demo y un viaje reservado, y comprobar el login (se puede repetir: no duplica nada):

```bash
./scripts/seed-demo.sh
```

**Resultado esperado:** `propiedades demo: 12 creadas, 0 ya existían`, `viaje demo reservado en «Casa del lago»` y `✅ login demo OK · dueño: demo-owner@clonair.local · huésped: demo-guest@clonair.local · contraseña: Demo1234!`

5. Abrir: front http://localhost:8081 · API http://localhost:8080 · Swagger http://localhost:8080/swagger-ui
6. Apagar y borrar los datos:

```bash
docker compose --profile app down -v
```

### Opción B · Desarrollo (DB en contenedor; back y front locales con hot reload)

**Inicio rápido:** `./scripts/dev.sh` hace todos los pasos de abajo (copia los `.example` si faltan, levanta la DB, el back, los datos de demo y el front) y `Ctrl+C` corta todo. `./scripts/dev.sh --down` apaga la DB.

Paso a paso (cada comando en su bloque, desde la carpeta indicada):

**1. Clonar** (ver opción A, pasos 1–2) y copiar los `.example`.

**2. Fijar versiones** (opcional si ya tenés JDK 21+ y Node 22.22.2+). Desde `backend/`: `sdk env install` · desde `frontend/airbnb_clone/`: `nvm install`.

**3. Levantar la DB** (desde la raíz):

```bash
docker compose up -d --wait
```

**Resultado esperado:** `Container clonair-db-1 Healthy`.

**4. Levantar el back** (en una terminal nueva, desde `backend/`):

```bash
./mvnw spring-boot:run
```

**Resultado esperado:** el log termina en `Started BackApplication in … seconds`. Chequeo (desde otra terminal):

```bash
curl -s -w '\n%{http_code}\n' http://localhost:8080/actuator/health
```

→ `200` y `{"status":"UP"}` en `/actuator/health` (público; incluye la conexión a MySQL sin exponer detalles).

**5. Crear los usuarios y las propiedades de demo** (desde la raíz):

```bash
./scripts/seed-demo.sh
```

**Resultado esperado:** `✅ login demo OK · dueño: demo-owner@clonair.local · huésped: demo-guest@clonair.local · contraseña: Demo1234!`.

**6. Levantar el front** (en una terminal nueva, desde `frontend/airbnb_clone/`):

```bash
npm ci
```

```bash
npm run dev
```

**Resultado esperado:** `VITE … ready` y `Local: http://localhost:5173/`. Abrir esa URL.

**7. Verificar todo** (desde la raíz):

```bash
./scripts/verify.sh
```

**Resultado esperado:** `server: ✅ build ✅ tests (465) ✅ cobertura` y `client: ✅ lint ✅ build ✅ tests`, y al final `✅ VERIFY OK`.

**8. Apagar y limpiar:** `Ctrl+C` en las terminales del back y del front, y desde la raíz:

```bash
docker compose down -v
```

### Windows

- Usar **Git Bash o WSL** para los `.sh`. Antes de clonar: `git config --global core.autocrlf input` (los scripts necesitan finales de línea LF).
- En `cmd`/PowerShell el back se levanta con `mvnw.cmd spring-boot:run` y los archivos se copian con `copy backend\src\main\resources\env.properties.example backend\src\main\resources\env.properties`.
- Docker Desktop con WSL2.

### Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `Failed to parse the host:port pair 'localhost:${DB_PORT}'` | `env.properties` no está en el classpath | copiarlo a `backend/src/main/resources/env.properties` (no a `backend/`) |
| `Access denied for user 'clonair'` | `env.properties` viejo con otra contraseña, o volumen creado con otras credenciales | volver a copiar el `.example` y `docker compose down -v` |
| `Bind for 0.0.0.0:3306 failed: port is already allocated` | hay otro MySQL local | apagarlo, o `DB_PORT=3307 docker compose up -d --wait` y `DB_PORT=3307` en `env.properties` |
| `./mvnw: Permission denied` | checkout viejo sin bit de ejecución | `chmod +x backend/mvnw` o `sh mvnw …` |
| `release version 21 not supported` | JDK menor a 21 | instalar JDK 21 (ver Prerrequisitos) |
| La home muestra «No pudimos cargar los alojamientos» | la API no responde | comprobar que `GET /actuator/health` dé 200 y tocar «Reintentar» |
| API devuelve 400 / 401 / 403 / 404 / 409 | errores con `application/problem+json` | 400: JSON/valor inválido; 401: sesión o credenciales inválidas; 403: sin permiso; 404: recurso inexistente; 409: username duplicado. Leer `detail`; los errores internos devuelven 500 sin detalles sensibles |
| `seed-demo.sh` → `register → 000` | el back todavía no arrancó | esperar el `200` del paso 4 |

_Verificado el 2026-12-23 en Ubuntu desde un clon limpio, con Java 21, Node 22.24 y Docker 29.10. Opción B: sin cambios, salvo los mirrors de descarga que pide la nube ([SETUP](docs/SETUP.md#docker-en-la-nube)). Opción A: en la nube hizo falta agregar el certificado y el proxy del entorno a una copia de los Dockerfiles; sin proxy no hace falta._

## Tests y calidad

`./scripts/verify.sh` compila, revisa el estilo y corre los tests de las dos partes (`--server` o `--client` para una sola).

- **Back:** JUnit y Spring, con una MySQL efímera por Testcontainers. Solo necesita Docker corriendo, sin `env.properties` ni la DB de compose. JaCoCo exige al menos 40 % de líneas cubiertas.
- **Front:** Vitest, React Testing Library y MSW. No necesita API ni Docker. `npm run test:coverage`, desde `frontend/airbnb_clone/`, mide la cobertura.

Las mediciones del día están en [`docs/STATUS.md`](docs/STATUS.md); la estrategia y cómo correr un solo test, en [`docs/TESTING.md`](docs/TESTING.md).

Las pruebas de punta a punta usan Playwright en 1280 y 375 px de ancho y necesitan Docker y Node:

```bash
./scripts/e2e.sh
```

**Resultado esperado:** `70 passed`. El script levanta la app en contenedores con una base propia, crea los datos de demo y al terminar borra todo eso; tus datos de desarrollo no se tocan. Los puertos 8080 y 8081 tienen que estar libres. El reporte queda en `e2e/playwright-report/index.html`.

Corren en Chromium. Para otro navegador: `E2E_BROWSER=firefox ./scripts/e2e.sh` o `E2E_BROWSER=webkit ./scripts/e2e.sh`. WebKit es el motor de Safari, pero no reemplaza probar en un Safari real.

## Cómo se trabaja

Flujo de ramas, commits y PR en [`CONTRIBUTING.md`](CONTRIBUTING.md). El repo está preparado para agentes: empiezan por [`AGENTS.md`](AGENTS.md), toman la primera tarea de [`docs/BACKLOG.md`](docs/BACKLOG.md), otro agente revisa cada PR en una sesión nueva y se mergea con esa aprobación y los checks en verde.

La rama principal es `main`.

## Estado y roadmap

Todavía no hay una versión publicada: los cambios de cada una están en [`CHANGELOG.md`](CHANGELOG.md). [`docs/STATUS.md`](docs/STATUS.md) (dónde estamos y qué sigue) · [`docs/BACKLOG.md`](docs/BACKLOG.md) (tablero) · [`docs/ROADMAP.md`](docs/ROADMAP.md) (fases) · [auditoría de cierre](docs/audits/2026-12-22-closeout.md).

Gracias a [No Country](https://www.nocountry.tech/) por la simulación.

## Licencia

[MIT](LICENSE), acordada por el equipo. Incluye las ilustraciones de `scripts/demo-images/`. «Airbnb» y su logo son marcas de Airbnb, Inc. y no forman parte de la licencia.
