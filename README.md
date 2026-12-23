<h1 align="center">🏡 Clonair · Clon de Airbnb</h1>

<p align="center">Plataforma para publicar y buscar alojamientos · Spring Boot + React · proyecto de equipo de No Country (c15-33-ft-java-react)</p>

<p align="center">
  <a href="https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/workflows/ci.yml?query=branch%3Amain"><img alt="CI" src="https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="CHANGELOG.md"><img alt="Versión 0.1.0" src="https://img.shields.io/badge/versi%C3%B3n-0.1.0-orange"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-green"></a>
  <img alt="Java" src="https://img.shields.io/badge/Java-17-blue">
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring%20Boot-3.2-6DB33F">
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB">
</p>

<p align="center">
  <img src="docs/images/home.webp" alt="Pantalla principal con las cuatro propiedades de demo, sus filtros y el buscador" width="720">
</p>

## Qué es

Clon de Airbnb desarrollado en 5 semanas (dic-2023) durante la simulación laboral de [No Country](https://www.nocountry.tech/). En 2026 se retomó para dejarlo como pieza de portfolio, con tests, CI, contenedores y documentación. No es un producto comercial ni tiene relación con Airbnb.

**Qué se puede hacer**

- Registrarse e iniciar sesión con JWT, con los roles USER y OWNER.
- Buscar alojamientos por país y capacidad, y filtrarlos por tipo, ambiente, precio y servicios.
- Editar el perfil propio.
- Ver el detalle de un alojamiento, con su galería de fotos y sus servicios, y compartir su enlace.
- Publicar, editar y borrar propiedades con fotos (OWNER).
- Administrar usuarios y propiedades (ADMIN). Para probarlo en local: `./scripts/create-admin.sh`.

**Qué es simulado:** el pago. Las fechas, la disponibilidad y los permisos de las reservas son reales, pero no se cobra nada ni se piden datos de pago. Lo que falta está en el [backlog](docs/BACKLOG.md).

🔗 [Demo online](https://matiasnicolasacevedo.github.io/c15-33-ft-java-react/): el front real con la API simulada en tu navegador. Se entra en un clic como huésped, anfitrión o ADMIN.

🎬 [Video de la versión original](https://youtu.be/30RxYVl8nh8) (diciembre de 2023: algunas pantallas cambiaron)

## Stack

| Parte | Tecnologías |
|---|---|
| Back (`backend/`) | Java 17 · Spring Boot 3.2.12 (Web, Data JPA, Security) · JWT (jjwt 0.11.5) · MySQL 8.4 · springdoc-openapi 2.2 · Maven Wrapper |
| Front (`frontend/airbnb_clone/`) | React 18.2 · Vite 6 · React Router 7 · Tailwind CSS 3 + Material Tailwind · JavaScript |
| Infra local | Docker Compose (MySQL + back + front con nginx) |

Arquitectura, modelo de datos y endpoints: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Levantar el proyecto en local

### Prerrequisitos

| Herramienta | Versión | Cómo comprobarla | Cómo instalarla |
|---|---|---|---|
| Git | cualquiera reciente | `git --version` | https://git-scm.com/downloads |
| Docker + Compose v2 | Docker 24+ | `docker compose version` | https://docs.docker.com/get-docker/ |
| JDK (solo opción B) | 17 (también compila con 21) | `java -version` | SDKMAN: `sdk env install` en `backend/` (usa `backend/.sdkmanrc`) |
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
> **Producción:** definir en el proveedor las variables `APP_PORT`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`, `JWT_SECRET` (clave propia generada con `openssl rand -base64 32`, nunca la pública del `.example`), `CORS_ALLOWED_ORIGINS` (orígenes exactos del front propio) y, opcionalmente, `JWT_EXPIRATION` (y `SPRING_DATASOURCE_URL` si la DB no está en `localhost`). Detalle de cada variable en [`docs/SETUP.md`](docs/SETUP.md).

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

**2. Fijar versiones** (opcional si ya tenés JDK 17+ y Node 22.22.2+). Desde `backend/`: `sdk env install` · desde `frontend/airbnb_clone/`: `nvm install`.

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

**Resultado esperado:** `server: ✅ build ✅ tests (301) ✅ cobertura` y `client: ✅ lint ✅ build ✅ tests`, y al final `✅ VERIFY OK`.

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
| `invalid target release: 17` | JDK menor a 17 | instalar JDK 17 o 21 (ver Prerrequisitos) |
| La home muestra «No pudimos cargar los alojamientos» | la API no responde | comprobar que `GET /actuator/health` dé 200 y tocar «Reintentar» |
| API devuelve 400 / 401 / 403 / 404 / 409 | errores con `application/problem+json` | 400: JSON/valor inválido; 401: sesión o credenciales inválidas; 403: sin permiso; 404: recurso inexistente; 409: username duplicado. Leer `detail`; los errores internos devuelven 500 sin detalles sensibles |
| `seed-demo.sh` → `register → 000` | el back todavía no arrancó | esperar el `200` del paso 4 |

_Verificado el 2026-12-23 en Ubuntu desde un clon limpio, con Java 21, Node 22.24 y Docker 29.10. Opción B: sin cambios. Opción A: en la nube hizo falta agregar el certificado y el proxy del entorno a una copia de los Dockerfiles; sin proxy no hace falta._

## Tests y calidad

`./scripts/verify.sh` compila, revisa el estilo y corre los tests de las dos partes (`--server` o `--client` para una sola).

- **Back:** JUnit y Spring, con una MySQL efímera por Testcontainers. Solo necesita Docker corriendo, sin `env.properties` ni la DB de compose. JaCoCo exige al menos 40 % de líneas cubiertas.
- **Front:** Vitest, React Testing Library y MSW. No necesita API ni Docker. `npm run test:coverage`, desde `frontend/airbnb_clone/`, mide la cobertura.

Las mediciones del día están en [`docs/STATUS.md`](docs/STATUS.md); la estrategia y cómo correr un solo test, en [`docs/TESTING.md`](docs/TESTING.md).

Las pruebas de punta a punta usan Playwright en 1280 y 375 px de ancho y necesitan Docker y Node:

```bash
./scripts/e2e.sh
```

**Resultado esperado:** `40 passed`. El script levanta la app en contenedores con una base propia, crea los datos de demo y al terminar borra todo eso; tus datos de desarrollo no se tocan. Los puertos 8080 y 8081 tienen que estar libres. El reporte queda en `e2e/playwright-report/index.html`.

## Cómo se trabaja

Flujo de ramas, commits y PR en [`CONTRIBUTING.md`](CONTRIBUTING.md). El repo está preparado para agentes: empiezan por [`AGENTS.md`](AGENTS.md), toman la primera tarea de [`docs/BACKLOG.md`](docs/BACKLOG.md), otro agente revisa cada PR en una sesión nueva y se mergea con esa aprobación y los checks en verde.

La rama principal es `main`.

## Estado y roadmap

Cambios de cada versión en [`CHANGELOG.md`](CHANGELOG.md). [`docs/STATUS.md`](docs/STATUS.md) (dónde estamos y qué sigue) · [`docs/BACKLOG.md`](docs/BACKLOG.md) (tablero) · [`docs/ROADMAP.md`](docs/ROADMAP.md) (fases) · [auditoría de cierre](docs/audits/2026-12-22-closeout.md).

## Capturas

La app actual con los datos de `./scripts/seed-demo.sh`. Las imágenes de las propiedades son ilustraciones hechas para este proyecto.

**Detalle de una propiedad**

<img src="docs/images/detail.webp" alt="Detalle de «Casa frente al mar» con su imagen, anfitrión, capacidad y precio por noche" width="720">

**Propiedades del dueño**

<img src="docs/images/owner-properties.webp" alt="Lista de propiedades del usuario demo, con los botones Editar y Eliminar en cada una" width="720">

**En el celular**

<p>
  <img src="docs/images/home-mobile.webp" alt="Pantalla principal en un celular" width="240">
  <img src="docs/images/detail-mobile.webp" alt="Detalle de una propiedad en un celular" width="240">
  <img src="docs/images/property-form-mobile.webp" alt="Formulario para publicar una propiedad en un celular" width="240">
</p>

**API en Swagger**

<img src="docs/images/swagger.webp" alt="Endpoints de propiedades en Swagger" width="720">

El diagrama entidad-relación está en [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md#modelo-de-datos).

## Equipo

| Persona | Rol | LinkedIn |
|---|---|---|
| Mateo Jeremías Pinto | Team Lead | [perfil](https://www.linkedin.com/in/mateo-jeremias-pg/) |
| Tomas Augusto Bran | Frontend | [perfil](https://www.linkedin.com/in/tomas-augusto-bran-70745616a/) |
| Leandro Rossi | Frontend | [perfil](https://www.linkedin.com/in/leandro-rossi-a964a020/) |
| Brayan Sanchez | Frontend | [perfil](https://www.linkedin.com/in/brayan-sanchez-2355b1199/) |
| Francisco Ziegler | Backend | [perfil](https://www.linkedin.com/in/franciscoziegler/) |
| Matias Nicolas Acevedo | Backend · mantenedor de la retoma | [perfil](https://www.linkedin.com/in/matias-nicolas-acevedo/) |

Gracias a [No Country](https://www.nocountry.tech/) por la simulación.

## Licencia

[MIT](LICENSE), acordada por el equipo. Incluye las ilustraciones de `scripts/demo-images/`. «Airbnb» y su logo son marcas de Airbnb, Inc. y no forman parte de la licencia.
