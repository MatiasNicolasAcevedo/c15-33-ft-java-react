# Arquitectura

Actualizado el 2026-12-23 (T-043). ⚠️ marca una limitación conocida, con su código en la auditoría o el Backlog.

## Componentes

```mermaid
flowchart LR
  subgraph Navegador
    SPA["SPA React 18 + Vite<br/>frontend/airbnb_clone"]
  end
  subgraph "docker compose (local)"
    C["client · nginx :8081<br/>(profile app)"]
    S["server · Spring Boot :8080<br/>(profile app o ./mvnw)"]
    DB[("db · MySQL 8.4 :3306<br/>volumen clonair_db-data")]
  end
  SPA -- "VITE_API_URL + /v1/api · JWT (Bearer)" --> S
  C -- "sirve dist/" --> SPA
  S -- "JPA/Hibernate (ddl-auto=update)" --> DB
```

## Flujo de un request

```mermaid
sequenceDiagram
  participant F as Front (apiRequests.jsx)
  participant J as JwtAuthenticationFilter
  participant C as Controller
  participant S as Service (*ServiceImp)
  participant R as Repository (Spring Data)
  participant D as MySQL
  F->>J: GET /v1/api/property (público, sin token)
  opt Si viene un Bearer token
    J->>J: valida firma/expiración, carga UserDetails
  end
  J->>C: continúa (GET público)
  C->>S: getAll()
  S->>R: findAll()
  R->>D: SELECT …
  D-->>R: filas
  S-->>C: List<PropertyResponse> (record)
  C-->>F: 200 JSON
  Note over C,F: Errores MVC y dominio → GlobalExceptionHandler → status + ProblemDetail
  Note over J,F: JWT inválido / falta autenticación → 401; permiso insuficiente → 403
```

## Autenticación

```mermaid
sequenceDiagram
  participant U as Usuario
  participant F as Front
  participant A as AuthController /v1/api/auth
  participant M as AuthenticationManager (DAO + BCrypt)
  participant JS as JwtService
  U->>F: email + contraseña
  F->>A: POST /login
  A->>M: authenticate()
  M-->>A: OK / BadCredentials (→ 401 ProblemDetail)
  A->>JS: getToken(user) (HS256, secreto y expiración configurados)
  A-->>F: { token, role[] }
  F->>F: localStorage.setItem('token')  (⚠️ S-8)
```

- Stateless (`SessionCreationPolicy.STATELESS`), CSRF deshabilitado. Públicos: `/v1/api/auth/*`, `/swagger-ui/**`, `/v3/api-docs/**`, GET de catálogo/imágenes, `/error` y `GET /actuator/health`.
- Roles `USER`, `OWNER`, `ADMIN` (`Role.java`) como authorities **sin prefijo** `ROLE_`. `SecurityConfig` restringe listado y borrado de usuarios a ADMIN; el chequeo OWNER/dueño permanece en `PropertyServiceImp` e `ImageServiceImp`, y el de perfil propio en `UserServiceImp`.

## Modelo de datos

```mermaid
erDiagram
  USER ||--o{ PROPERTY : "publica (OneToMany, cascade ALL)"
  USER ||--o{ RESERVATION : "reserva como huésped"
  PROPERTY ||--o{ RESERVATION : "se reserva"
  PROPERTY ||--|| LOCATION : "OneToOne"
  PROPERTY ||--o{ IMAGE : "OneToMany mappedBy property"
  PROPERTY ||--o{ PROPERTY_SERVICE_TYPES : "ElementCollection (enum)"
  USER { string id PK "uuid2" string username UK string password "BCrypt" string firstname string lastname string country string role string contact text description }
  PROPERTY { string id PK string title string category string subCategory string description double value boolean active int bathroom int bed int bedroom }
  LOCATION { string id PK string country string city }
  IMAGE { string id PK string mime string name blob content "LONGBLOB" string url "sin uso" int position "orden de subida; nulo en las viejas" }
  RESERVATION { string id PK date checkIn date checkOut int guests decimal nightlyPrice decimal total string status "CONFIRMED | CANCELLED" datetime createdAt }
```

Sin migraciones: Hibernate crea/actualiza el esquema.

**Reservas** ([spec](specs/reservations.md)). `ReservationServiceImp` bloquea la fila de la propiedad (`findByIdForUpdate`) y recién entonces busca choques: el bloqueo tiene que ser la primera lectura de la transacción. «Hoy» sale de un `Clock` inyectado y se calcula en UTC−12. Borrar un usuario o una propiedad borra sus reservas en la base, con `ON DELETE CASCADE`: no hay código de borrado que mantener. No hay pagos.

## Endpoints principales

Prefijo `/v1/api`. Contrato vivo: http://localhost:8080/v3/api-docs (Swagger UI en `/swagger-ui`).

| Endpoint | Pantalla (front) | Estado |
|---|---|---|
| `POST auth/register`, `POST auth/login` | `components/forms/Forms.jsx` | Registro 201 + token, con teléfono (`contact`) opcional; login 200 + token/role. Registro público solo USER/OWNER; ADMIN solo con `scripts/create-admin.sh`, en local. |
| `GET property` | Home `shared/CardContainer` y filtros | Público (sin token). Muestra `hostName` (nombre del dueño, o «Anfitrión» si falta), nunca su mail. Las inactivas solo las ven su dueño y ADMIN |
| `GET property/{id}` | `cards/DetailContainerCard` | Público (sin token). Inactiva: 404 para quien no es su dueño ni ADMIN |
| `GET property/user/{id}` | `owner/PropertiesContainer`, `admin/UserPropertiesDialog` | Público (sin token), con la misma regla para las inactivas |
| `POST property` (multipart) | `property/PropertyRegister` | 201 con la propiedad, como en su detalle; OWNER. Reglas en `PropertyRequest` |
| `PUT property/{id}` (multipart) | `owner/PropertiesUpdateForm` | 200 sin cuerpo; solo dueño. Mismas reglas que el alta, pero las fotos son opcionales. `keptImageIds` lleva los ids que se conservan (vacío: ninguno), en el orden en que quedan; la primera foto es la portada. Las de `images` se agregan al final o en los lugares de `newImagePositions` (uno por foto nueva, desde 0, entre todas las que quedan), entre 1 y 10 en total. Sin ese campo, las nuevas reemplazan a todas |
| `DELETE property/{id}` | `owner/PropertiesContainer`, `admin/UserPropertiesDialog` | 204 sin cuerpo; solo dueño o ADMIN. Borra también su ubicación e imágenes, nunca la cuenta |
| `GET user` | `admin/AdminPanel` | Solo ADMIN (`hasAuthority`, sin prefijo `ROLE_`) |
| `GET user/{id}`, `GET user/username/{u}` | `user/PersonalInfoForm`, `admin/AdminPanel` | Solo el propio perfil; ADMIN, todos. Ajeno: 403 |
| `PUT user/{id}` | `user/PersonalInfoForm` | 200 con el perfil actualizado; solo el propio, tampoco ADMIN. Reglas en `UserRequest`: reemplaza los cinco campos, así que un opcional que no llega queda vacío. Ignora mail, contraseña y rol |
| `DELETE user/{id}` | `admin/AdminPanel` | 204 sin cuerpo; solo ADMIN |
| `GET img/{id}`, `GET img/{id}/url` | `shared/PropertyPhoto` | Público si la propiedad está activa: el front arma la URL con cada id de `imageIds`. Inactiva: 404, salvo para su dueño, ADMIN y quien tiene un viaje ahí (la portada de «Mis viajes»); el front la pide con el token |
| `PUT img/{id}` (multipart), `DELETE img/{id}` | — | 204 sin cuerpo; solo el dueño de la propiedad. Borrar la última foto da 409. Las imágenes se cargan con su propiedad: JPEG, PNG o WebP según el contenido, de 1 a 10 por propiedad y hasta 10 MB cada una |
| `POST reservation` | `reservation/ReservationCard` | 201 con la reserva; USER, u OWNER si la propiedad no es suya. Fechas ocupadas: 409; propiedad inactiva o sin dueño: 404; huésped borrado mientras reserva: 401 |
| `GET reservation/mine` | `user/Trips` | 200, por fecha de llegada; con `propertyActive`, `cancellable` y la primera foto (`imageId`) |
| `DELETE reservation/{id}` | `user/Trips` | 204 y pasa a `CANCELLED`, también si se repite; solo su huésped. Viaje ya empezado: 409 |
| `GET property/{id}/reserved-dates` | `reservation/ReservationCard` | Público (sin token). Solo `checkIn` y `checkOut` de las confirmadas que no terminaron. Inactiva: 404, como el detalle |

Los GET de propiedades e imágenes son públicos, salvo los de una propiedad inactiva; las escrituras requieren autenticación y conservan las reglas de servicio existentes. El antiguo permiso `/v1/api/render/*` se quitó. CORS permite solo los orígenes configurados en `CORS_ALLOWED_ORIGINS` y procesa preflight antes de autenticar. Los errores de rol de registro son 400 y username duplicado 409.

## Matriz de permisos

**API.** «Dueño» es el OWNER del recurso pedido; en una reserva, su huésped. La comprueba `PermissionMatrixIntegrationTest`, que falla si aparece un endpoint sin fila.

| Endpoint | Sin sesión | USER | OWNER (ajeno) | Dueño | ADMIN |
|---|---|---|---|---|---|
| `POST auth/register`, `POST auth/login` | ✅ | ✅ | ✅ | ✅ | ✅ |
| `GET property`, `GET property/{id}`, `GET property/user/{id}` (activas) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Las mismas, propiedades inactivas (T-019) | no se ven | no se ven | no se ven | ✅ | ✅ |
| `GET property/{id}/reserved-dates` (activas) | ✅ | ✅ | ✅ | ✅ | ✅ |
| `POST reservation` | 401 | ✅ | ✅ | 403 (propiedad propia) | 403 |
| `GET reservation/mine` | 401 | ✅ | ✅ | ✅ | 403 |
| `DELETE reservation/{id}` | 401 | solo la propia | 403 | ✅ | 403 |
| `POST property` | 401 | 403 | ✅ | ✅ | 403 |
| `PUT property/{id}` | 401 | 403 | 403 | ✅ | 403 |
| `DELETE property/{id}` | 401 | 403 | 403 | ✅ | ✅ |
| `GET img/{id}`, `GET img/{id}/url` (propiedad activa) | ✅ | ✅ | ✅ | ✅ | ✅ |
| Las mismas, propiedad inactiva (T-047) | 404 | solo con un viaje ahí | solo con un viaje ahí | ✅ | ✅ |
| `PUT img/{id}`, `DELETE img/{id}` | 401 | 403 | 403 | ✅ | 403 |
| `GET user` | 401 | 403 | 403 | 403 | ✅ |
| `GET user/{id}`, `GET user/username/{u}` | 401 | solo el propio | 403 | ✅ | ✅ |
| `PUT user/{id}` | 401 | solo el propio | 403 | ✅ | solo el propio |
| `DELETE user/{id}` | 401 | 403 | 403 | 403 | ✅ |

**Pantallas.** `src/routes/ProtectedRoute.jsx` las aplica en `Routes.jsx` y las comprueba `Routes.test.jsx`. Es una ayuda de uso: la seguridad la da la API. Salvo la portada, cada pantalla es un archivo aparte que se descarga al abrirla: mientras tanto sigue a la vista la anterior o, al entrar por su dirección, el encabezado con «Cargando…». Si no llega, `LateScreen` ofrece reintentar o recargar (recargar hace falta tras publicar una versión nueva). Los diálogos de ingreso, registro y filtros y el menú de la cuenta también se descargan al abrirlos (`src/hooks/useOnDemand.js`). En el build, `retry.vite.js` baja los archivos con `fetch` antes de importarlos: sin eso, algunos navegadores no repiten una descarga que falló.

| Pantalla | Sin sesión | USER | OWNER | ADMIN |
|---|---|---|---|---|
| `/`, `/property-detail/:id`, `/filtered-*` | ✅ | ✅ | ✅ | ✅ |
| `/account-settings`, `/personal-info` | pide login | ✅ | ✅ | ✅ |
| `/trips` | pide login | ✅ | ✅ | aviso |
| `/property-register`, `/properties`, `/properties-form/:id` | pide login | aviso | ✅ | aviso |
| `/admin-panel` | pide login | aviso | aviso | ✅ |

Mientras se restaura la sesión se muestra «Cargando…». Si la sesión vence con una pantalla abierta, la pantalla sigue a la vista para no perder lo escrito.

## Errores y health

`GlobalExceptionHandler` extiende `ResponseEntityExceptionHandler` para conservar los códigos MVC (JSON inválido 400, método 405, media type 415) y mapear excepciones de dominio a 400/403/404/409. Seguridad usa `SecurityProblemHandler` tanto en `AuthenticationEntryPoint`/`AccessDeniedHandler` como en el filtro JWT. Credenciales malas y usuario desconocido devuelven el mismo 401 y challenge `WWW-Authenticate: Bearer`. Un Bearer inválido produce 401 también en rutas públicas; no se cambia su acceso anónimo.

La API lee y responde solo JSON, además de los formularios con fotos y las imágenes. springdoc trae la biblioteca de YAML y Spring la activaría sola; `JsonConfig` quita ese conversor, porque leer un texto largo en YAML es muy caro y permitía saturar el servidor sin sesión (T-059).

La validación usa Bean Validation (`@Valid`) en `RegisterRequest`, `LoginRequest`, `PropertyRequest` y `UserRequest`, con las reglas propias en `common/validation`. Un dato inválido devuelve 400 con un mensaje por campo en `errors`: `{"detail":"Hay datos inválidos","errors":{"value":"debe ser mayor a 0"}}`. Un JSON con un valor que no se puede convertir, como una fecha imposible, un decimal en un campo entero o un número fuera de rango, responde igual con el primer campo que falla. Las reglas que comprueba un servicio usan el mismo formato: `new BadRequestException(Map.of("guests", "admite hasta 3"))`. El login solo exige que los datos estén, porque hay cuentas anteriores a la regla de contraseñas. Las listas de un formulario se mandan repitiendo el nombre (`services=WIFI&services=POOL`): un nombre con índice, como `services[0]`, da 400 con ese campo. Una subida de más de 50 MB en total se corta antes con 413; una mal formada o con más archivos de los que admite Tomcat, con 400 y sin `errors`.

Cuerpo: `application/problem+json` con `type`, `title`, `status`, `detail`, `instance`. Errores internos → 500 genérico; no se envían SQL, excepciones ni stack traces. `/error` está permitido y `ProblemErrorController` mantiene ese contrato para el despacho del contenedor.

Actuator expone únicamente `health` por HTTP/JMX; `/actuator/health` es público, devuelve solo `status` y verifica MySQL. Compose y `scripts/dev.sh` esperan ese endpoint. El front usa `response.ok`: registro 201 y deletes 204 conservan su compatibilidad. Login, registro y alta de propiedad lanzan `ApiError` y el formulario muestra el motivo (`services/apiErrors.js`). Al abrir la app, `AuthProvider` recupera al usuario del token guardado: lo borra ante 401 y lo conserva ante cualquier otro error. `PropertyResponse` devuelve `services` (los mismos nombres que acepta el alta) e `imageIds`, en el orden que eligió el dueño (la primera es la portada): cada imagen se pide en `GET /v1/api/img/{id}`.

## Demo online

La [demo](https://matiasnicolasacevedo.github.io/clonair-demo/) es solo el front, publicada en GitHub Pages: no hay back ni base. `src/demo/demoApi.js` responde a los pedidos en el navegador con las mismas reglas visibles que la API y guarda los datos en `localStorage`, así que cada visita tiene los suyos. Un aviso arriba de las pantallas lo aclara. `.github/workflows/demo.yml` la construye y la prueba en cada PR; la publica un repositorio aparte, [clonair-demo](https://github.com/MatiasNicolasAcevedo/clonair-demo), porque en este fork Pages está deshabilitado ([demo-repo](demo-repo/README.md)). `DEMO_BASE` cambia la carpeta del sitio. No entra en el build normal: `scripts/check-demo-build.sh` lo comprueba en ese workflow. **Si cambia el contrato o una regla de la API, hay que cambiar también `demoApi.js`; si cambian la forma de sus datos o `seed.js`, subir `STATE_VERSION`.** Decisiones en [T-044](tasks/T-044-online-demo.md) y [T-058](tasks/T-058-demo-repo.md).

## Arquitectura objetivo

- Tests con la misma DB que producción vía Testcontainers → [ADR 0001](adr/0001-testcontainers-mysql.md).
- Migración por escalones protegida por tests (Boot 3.2 → 3.5 → 4.x, Java 17 → 21 → 25, Vite/React/Router por separado) → [ADR 0002](adr/0002-migration-path.md).
- Se mantiene JWT stateless, con secreto y expiración por configuración, reglas por rol en `SecurityConfig` y errores `ProblemDetail` → [ADR 0003](adr/0003-jwt-stateless-auth.md).
- Se mantienen las carpetas `backend/` y `frontend/airbnb_clone/` → [ADR 0004](adr/0004-keep-folder-layout.md).
- A futuro (P2): DTOs en todas las respuestas, Flyway, imágenes fuera de la DB, paginación.
