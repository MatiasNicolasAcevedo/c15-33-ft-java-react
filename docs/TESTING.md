# Estrategia de testing

Estable. Base de auditoría (2026-10-10): back **1 test, 16,8 % líneas / 1,0 % ramas**. Tras T-008: **118 tests, 82,54 % líneas (520/630), umbral 40 %**; front T-009: **6 tests, 1,65 % líneas (54/3254), umbral 1 %**; E2E T-013: **5 recorridos en 2 anchos**. Gate: `./scripts/verify.sh`.

La revisión independiente de T-008 sobre `4eb7e2f` reprodujo el gate con 118 tests y midió 82,59 % (517/626) en su ejecución; PropertyServiceImp conservó 95,07 % (135/142). Se conserva la medición de implementación como referencia y ambas evidencias en la tarea, sin atribuirles el mismo conteo de líneas.

T-009 fue aprobada en revisión independiente sobre `e5de840` y mergeada en #13 (`dc27563`). Se reprodujeron los 6 tests, cobertura 1,65 %, umbral 1 %, rechazo al exigir 100 %, archivo individual y ambos gates. T-012 alineó el contrato de imágenes (`imageIds`) y agregó `CardContainer.test.jsx`, que prueba las cuatro pantallas del catálogo hasta el detalle; T-011 agregó ahí los estados de carga, error, vacío y reintento de la home.

## 1. Pirámide y herramientas

| Capa | Herramientas | Qué cubre |
|---|---|---|
| Back · unitarios | JUnit 5 (Jupiter, vía `spring-boot-starter-test`), AssertJ, Mockito con mesura | servicios y lógica de dominio (`*ServiceImp`, `JwtService`, mapeos) |
| Back · slice web | `@WebMvcTest` + `spring-security-test` (`@WithMockUser`, `jwt()`) | controllers: validación, códigos HTTP, formato de error, permisos |
| Back · slice JPA | `@DataJpaTest` + Testcontainers | solo queries propias de los repositorios |
| Back · integración | `@SpringBootTest(webEnvironment = RANDOM_PORT)` + **Testcontainers MySQL 8.4** | flujos completos (registro → login → alta de propiedad) |
| Back · cobertura | **JaCoCo** con umbral en `verify` | — |
| Front · componentes | **Vitest** + **React Testing Library** (consultas por rol/label) + `@testing-library/user-event` | comportamiento visible, estados loading/error/empty |
| Front · API | **MSW** (mocks basados en `/v3/api-docs`) | `services/apiRequests.jsx` y pantallas que llaman a la API |
| Front · cobertura | Vitest coverage **v8** | — |
| E2E | **Playwright** (desktop 1280 + mobile 375), screenshots y traces en fallos | recorridos críticos contra `docker compose --profile app` |

Sin H2: la DB real es MySQL y los tests usan la misma vía Testcontainers ([ADR 0001](adr/0001-testcontainers-mysql.md)). Infra del back implementada en T-002, front en T-009 y E2E en T-013.

## 2. Qué testear y qué no

- **Sí:** reglas de negocio (quién puede crear/editar/borrar), validaciones, permisos por rol y por dueño, contratos de API (status + cuerpo), mapeos entidad → DTO, estados de UI (cargando, error, vacío), formularios.
- **No:** getters/setters de Lombok, records, enums, código generado, el framework (que Spring cargue un bean "porque sí").

## 3. Convenciones

- Ubicación: `backend/src/test/java/` espejando el paquete (`com.clonair.back.property.PropertyServiceImpTest`). Front: al lado del componente (`Componente.test.jsx`).
- Nombres: `metodo_condicion_resultado` en Java (`save_whenUserIsNotOwner_throws`); `it('muestra un error cuando la API falla')` en el front.
- Estructura **Arrange / Act / Assert** con una línea en blanco entre bloques.
- Datos de prueba con builders/factories (`TestData.owner()`), nunca datos compartidos mutables.
- **Archivo de referencia por tipo** (copiá su estilo):

| Tipo | Referencia |
|---|---|
| Unitario back | [UserServiceImpTest](../backend/src/test/java/com/clonair/back/user/UserServiceImpTest.java) (Mockito puro); [JwtServiceTest](../backend/src/test/java/com/clonair/back/security/jwt/JwtServiceTest.java) para JWT |
| `@WebMvcTest` | [AuthControllerTest](../backend/src/test/java/com/clonair/back/security/auth/AuthControllerTest.java) (filtros y SecurityConfig reales, servicios mockeados, sin DB) |
| Integración back | [AuthFlowIntegrationTest](../backend/src/test/java/com/clonair/back/security/auth/AuthFlowIntegrationTest.java) (HTTP real, puerto aleatorio y MySQL 8.4) |
| Componente front | [HostCardItem.test.jsx](../frontend/airbnb_clone/src/components/shared/HostCardItem/HostCardItem.test.jsx) (RTL: título, país, precio, primera imagen y cambio de props) |
| API front | [apiRequests.test.js](../frontend/airbnb_clone/src/services/apiRequests.test.js) (MSW: catálogo, vacío, HTTP 500 y error de red) |
| E2E | [owner-property.spec.ts](../e2e/tests/owner-property.spec.ts) (el propietario publica y borra; ayudas comunes en `support.ts`) |

T-008 agrega `ErrorHandlingIntegrationTest` (HTTP real: errores, JWT inválidos, health y mutaciones 201/204), `GlobalExceptionHandlerTest` (dominio, MVC y ausencia de detalles internos), `ProblemErrorControllerTest` (despacho del contenedor) y `AuthServiceTest` (duplicados y carrera de registro).

T-003 agrega [AuthorizationIntegrationTest](../backend/src/test/java/com/clonair/back/security/AuthorizationIntegrationTest.java) para roles, catálogo público y CORS, y [CorsConfigTest](../backend/src/test/java/com/clonair/back/security/config/CorsConfigTest.java) para denegar configuración vacía y comodines.

T-017 agrega [PropertyLifecycleIntegrationTest](../backend/src/test/java/com/clonair/back/property/PropertyLifecycleIntegrationTest.java): alta, edición y borrado por HTTP, comprobando en la base qué filas se borran y cuáles quedan.

T-018 agrega [ImageOwnershipIntegrationTest](../backend/src/test/java/com/clonair/back/image/ImageOwnershipIntegrationTest.java) (dueño, formatos y datos expuestos) e [ImageFormatTest](../backend/src/test/java/com/clonair/back/image/ImageFormatTest.java). Los archivos de prueba necesitan una firma JPEG, PNG o WebP real.

T-019 agrega [DataExposureIntegrationTest](../backend/src/test/java/com/clonair/back/security/DataExposureIntegrationTest.java) (qué ve cada rol de perfiles y propiedades) y [DetailContainerCard.test.jsx](../frontend/airbnb_clone/src/components/cards/DetailContainerCard/DetailContainerCard.test.jsx) (nombre del anfitrión).

T-020 agrega en el front `Forms.test.jsx`, `PropertyRegister.test.jsx` y `authContext.test.jsx` (errores de formularios y sesión), con los datos comunes en `src/test/session.js`. El setup simula `element.animate`, que jsdom no implementa y los botones de Material Tailwind usan al hacer clic.

T-021 agrega `PropertiesContainer.test.jsx`, `PersonalInfoForm.test.jsx` y `AdminPanel.test.jsx`, y amplía `DetailContainerCard.test.jsx` con el detalle abierto por enlace. Los handlers comunes responden también `GET /property/{id}`.

T-022 agrega [RequestValidationIntegrationTest](../backend/src/test/java/com/clonair/back/common/validation/RequestValidationIntegrationTest.java): qué campos rechaza cada endpoint, los valores en el límite y que no se guarde nada. `application-test.properties` repite los límites de subida de la app.

T-029 suma a `PropertiesContainer.test.jsx` el borrado: confirmar, cancelar, errores y pedido en curso. Mientras un diálogo de Material Tailwind está abierto o cerrándose, el resto de la página tiene `aria-hidden`: esperá a que desaparezca antes de consultar por rol. Cerrarse le lleva unos 500 ms, y más de 1 s con la CPU ocupada: por eso `src/test/setup.js` sube a 5 s la espera de Testing Library y `vite.config.js` a 20 s el límite por test.

T-027 agrega `src/test/axe.js` (`seriousViolations(container)`: fallas críticas y serias de axe) y lo usa en los tests de cada pantalla. jsdom no calcula contraste ni anchos: eso lo mira [accessibility.spec.ts](../e2e/tests/accessibility.spec.ts) con axe en un navegador, a 375 y 1280 px. Con un diálogo abierto, pasale el diálogo. Buscá los campos por su etiqueta (`getByLabelText`) y elegí en las listas con `user.selectOptions`.

T-026 agrega [PermissionMatrixIntegrationTest](../backend/src/test/java/com/clonair/back/security/PermissionMatrixIntegrationTest.java) (rol por endpoint; falla si hay un endpoint sin regla) y `Routes.test.jsx` (rol por pantalla, con el router real; usa el `AbortController` de Node porque Node 24 rechaza el de jsdom), y suma a `AdminPanel.test.jsx` el borrado de propiedades. T-032 suma el de usuarios: borra al elegido entre varios, cancelar y errores.

T-030 suma a `PropertyLifecycleIntegrationTest` la edición de fotos (reemplazar, repetir nombre, no elegir ninguna) y agrega `PropertiesUpdateForm.test.jsx`: datos cargados, campos que se mandan con `PUT`, errores y sesión vencida.

T-033 agrega `FilteredFilters.test.jsx`: elige los filtros en el diálogo y comprueba qué propiedades quedan, por tipo, por servicio, combinados y sin elegir nada. T-034 suma volver a filtrar con otros servicios, «6+» y el tope de precio.

T-036 agrega `DetailGallery.test.jsx`, `DetailServices.test.jsx` y `propertyOptions.test.js`, que lee los enums del back: un valor nuevo sin texto en español hace fallar el front. `Routes.test.jsx` y [detail.spec.ts](../e2e/tests/detail.spec.ts) comprueban el desplazamiento; `src/test/setup.js` simula `ResizeObserver` y `scrollTo`, que jsdom no tiene.

T-038 agrega [ReservationServiceImpTest](../backend/src/test/java/com/clonair/back/reservation/ReservationServiceImpTest.java) (reglas de fechas con un `Clock` fijo) y [ReservationIntegrationTest](../backend/src/test/java/com/clonair/back/reservation/ReservationIntegrationTest.java). Su test de concurrencia retiene la fila de la propiedad hasta que los dos pedidos están esperando, para que la carrera ocurra siempre: usalo de referencia para otros bloqueos.

T-047 agrega [ApplicationPropertiesTest](../backend/src/test/java/com/clonair/back/ApplicationPropertiesTest.java), el único que lee el `application.properties` real: valores por defecto y que las propiedades de la base existan. Suma a `ImageOwnershipIntegrationTest` quién ve las fotos de una propiedad inactiva y a `ReservationIntegrationTest` el huésped borrado mientras reserva. En el front, `src/test/photos.js` responde las fotos que piden token.

La configuración de Spring en tests usa exclusivamente `application-test.properties` vía `spring.config.location`, sin cargar `application.properties` ni importar `env.properties`. No necesita `APP_PORT`, `JWT_SECRET` ni variables de DB externas. [TestcontainersConfiguration](../backend/src/test/java/com/clonair/back/TestcontainersConfiguration.java) declara la MySQL como bean con `@ServiceConnection`: Spring administra su ciclo de vida y comparte el contexto entre las clases de integración. El recurso `src/test/resources/mysql-test-conf/my.cnf` reemplaza la configuración antigua de Testcontainers 1.19.3 para ser compatible con MySQL 8.4 (sin `skip-host-cache`). La DB es efímera, sin el volumen ni los datos de compose. Cada caso crea su propio usuario con un nombre distinto; el orden no importa.

Mientras una referencia no exista, la tarea que la necesita está bloqueada por la tarea de infra.

**Correr un solo test**

- Back (desde `backend/`, Docker corriendo para integración; sin DB de compose ni configuración manual): `./mvnw -q test -Dtest=BackApplicationTests` · método: `./mvnw -q test -Dtest='BackApplicationTests#contextLoads'`.
- Front (desde `frontend/airbnb_clone/`): `npx vitest run src/components/shared/HostCardItem/HostCardItem.test.jsx` · por nombre: `npx vitest run -t "texto del it"`.
- E2E (desde `e2e/`, con la app levantada): `npx playwright test tests/home.spec.ts` · un solo ancho: `--project=mobile`.

T-040 agrega [ProfileUpdateIntegrationTest](../backend/src/test/java/com/clonair/back/user/ProfileUpdateIntegrationTest.java) (quién edita, qué se guarda y que el rol, el mail y la contraseña no cambien), los casos de `PersonalInfoForm.test.jsx` y [profile.spec.ts](../e2e/tests/profile.spec.ts). Este último registra una cuenta por corrida, porque cambiar el nombre de la de demo rompería a los tests que corren a la vez; contra `dev.sh`, esa cuenta queda en la DB de desarrollo.

T-039 agrega `reservationDates.test.js` (reglas de fechas con el reloj fijo), `ReservationCard.test.jsx`, `Trips.test.jsx` y [reservation.spec.ts](../e2e/tests/reservation.spec.ts). Los dos anchos corren a la vez y reservan la misma propiedad: cada uno usa sus fechas, y borrar la propiedad al terminar borra las reservas. `user.type` no sirve en un `<input type="date">` de jsdom: usá `fireEvent.change`. Un diálogo recién abierto todavía tiene `opacity: 0`: comprobá que esté (`findByRole`, `toBeInTheDocument`), no `toBeVisible`, que falla según la carga de la máquina.

T-028 agrega [demo.spec.ts](../e2e/tests/demo.spec.ts): las 12 propiedades de `seed-demo.sh` aparecen una sola vez y con su foto, cada ambiente de la barra muestra las suyas, el huésped de demo inicia sesión y tiene un viaje, y el dueño ve un aviso en lugar de «Reservar». Si cambiás esos datos, cambiá también el test.

T-044 agrega los tests de la demo online: `src/demo/*.test.js*` (reglas de la API simulada, y que sus propiedades sean las de `seed-demo.sh`) y [online-demo.spec.ts](../e2e/demo-tests/online-demo.spec.ts), que recorre el build servido como GitHub Pages, sin API ni Docker. Para correrlo: `npm run build:demo` en `frontend/airbnb_clone/` y `npm run test:demo` en `e2e/`. Con `DEMO_BASE=/otra/` en los dos comandos se prueba bajo otra carpeta.

T-035 suma a `Routes.test.jsx` el logo, el pie, el título de cada pantalla y «Saltar al contenido», y agrega [brand.spec.ts](../e2e/tests/brand.spec.ts): comprueba lo mismo en un navegador y que el ícono de la pestaña exista.

T-042 reescribe `PropertyRegister.test.jsx` para el formulario compartido y suma a `AdminPanel.test.jsx` la búsqueda, el error de carga y axe. Para elegir archivos en un campo obligatorio usá `src/test/upload.js`: jsdom no ve los que carga `user-event`. En `accessibility.spec.ts` el panel se prueba con un ADMIN simulado en el navegador.

T-043 agrega `src/test/dialog.js`: abrí los diálogos con `findFocusedDialog(nombre)` si después comprobás el foco. El diálogo toma el foco un cuadro después de abrirse, y un test que confirma antes lo pierde; pasaba a veces en la CI y casi nunca en otros entornos. Para reproducir una carrera así, demorá `requestAnimationFrame` unos 60 ms en `setup.js`, sin commitearlo.

T-045 agrega `scripts/check-demo-build.sh`, que falla si el build normal contiene la demo, y dos pruebas de punta a punta: la posición al abrir un detalle por su dirección y la banda de la demo. Los países de los formularios están en español: buscá «Ciudad» con `exact`, porque también coincide con «Ciudad del Vaticano».

T-046 suma a `PropertyLifecycleIntegrationTest` conservar, quitar y agregar fotos, y a `ImageOwnershipIntegrationTest` una foto válida junto a una inválida. En el front, `problem(400, { campo: motivo })` de `src/test/session.js` responde como la API cuando nombra los campos.

T-049 agrega [loading.spec.ts](../e2e/tests/loading.spec.ts), que retiene o corta la descarga del código de una pantalla, y `scrollPosition.test.js`. `openPage` crea un router por llamada, como al abrir la página: con uno compartido, la pantalla anterior seguiría a la vista y haría sus pedidos.

T-055 suma a `loading.spec.ts` los diálogos y el menú que se descargan al abrirlos y el reintento de una pantalla, y agrega `OnDemandDialog.test.jsx` y `LateScreen.test.jsx`, que reciben la descarga como función y la hacen fallar. Al abrir un diálogo en un test, esperalo con `findByRole`: la primera vez llega después del clic. Los reintentos dependen del navegador y del build: probalos contra el build normal servido con `nginx.conf` y, en la nube, con `CHROMIUM_HEADLESS_SHELL=playwright`, que usa el mismo Chrome que GitHub en lugar de uno más nuevo.

T-050 pasa los tests a los paquetes de Boot 4. Los JSON se leen con Jackson 3 (`tools.jackson`, `asString()` en lugar de `asText()`). `frameworkErrors_haveTheSameFieldsAsOurs`, en `ErrorHandlingIntegrationTest`, comprueba el formato de los errores que arma Spring.

T-053 reemplaza `TestRestTemplate`, marcado para quitar, por [ApiClient](../backend/src/test/java/com/clonair/back/ApiClient.java), que envuelve `RestTestClient`. Una clase de integración nueva pide el puerto con `@LocalServerPort` y crea `new ApiClient(port)` en su `@BeforeEach`. Usa el cliente HTTP del JDK porque `HttpURLConnection` pierde el cuerpo del 401 de un POST y descarta `Origin`, lo que impediría probar CORS.

T-054 suma a `ErrorHandlingIntegrationTest` un token sin vencimiento y formularios mal codificados en PUT, PATCH y DELETE, y a `PropertyLifecycleIntegrationTest` una propiedad sin dueño, que solo se puede armar cambiando la fila en la base.

T-059 suma a `ErrorHandlingIntegrationTest` que un cuerpo YAML da 415 sin crear la cuenta, que pedir YAML da 406 y que la documentación de la API sigue saliendo en los dos formatos.

T-056 agrega a `PropertiesUpdateForm.test.jsx` ordenar las fotos con el teclado y elegir la portada, y a `PropertyLifecycleIntegrationTest` los lugares de las fotos nuevas y dos borrados simultáneos. Las fotos recién elegidas se muestran con una dirección `blob:`.

T-057 corre los recorridos y los de la demo también en Firefox y WebKit. Para saber si la pantalla es angosta usá `isNarrow(page)`, no `isMobile`, que Playwright no admite en Firefox. En la demo, esperá al catálogo antes de cambiar de página: cancelar una descarga cuenta como error en esos dos. Al abrir un diálogo, usá `expectDialogReady` antes de escribir. Si un aviso recibe el foco, comprobá que se lea y no solo `toBeVisible`, que acepta lo que quedó fuera de la pantalla: en la app, enfocalo con `focusNotice`.

**Infra E2E (T-013)**

`./scripts/e2e.sh` construye y levanta la app con `docker compose --profile app`, crea el usuario demo y corre los recorridos en 1280 y 375 px. Usa un proyecto de compose aparte (`clonair-e2e`) con su propio volumen y la DB en el puerto 3307 (`E2E_DB_PORT` lo cambia): no toca los datos de desarrollo y los suyos los borra al terminar. Los puertos 8080 y 8081 tienen que estar libres.

- Repetir tests sin reconstruir: `./scripts/e2e.sh --keep` y después `npx playwright test` desde `e2e/`. El script muestra el comando para apagar la app.
- Contra `./scripts/dev.sh`: `E2E_BASE_URL=http://localhost:5173 npx playwright test`. Sirve en la nube con proxy, donde `docker build` falla (ver [SETUP](SETUP.md) → Docker en la nube). Ahí la propiedad sembrada se crea en la DB de desarrollo y se borra al terminar.
- `global-setup.ts` publica una propiedad por API. Cada test que cree datos usa un título único y borra lo que creó. Si falla antes de borrar, contra `dev.sh` esa propiedad queda en la DB de desarrollo.
- Fallas: captura y trace en `e2e/test-results/`, y reporte en `e2e/playwright-report/` (`npm run report`). El job `e2e` los sube como `e2e-reports`. No hay reintentos: un test inestable se arregla.
- Otro navegador: `E2E_BROWSER=firefox` o `E2E_BROWSER=webkit`, con `./scripts/e2e.sh`, `npx playwright test` o `npm run test:demo`. En la CI, los recorridos los corre el job `e2e-browsers`, en paralelo con `e2e`; la demo, un paso del job `demo`.
- WebKit es el motor de Safari, no Safari: en Linux no tiene su selector de fechas ni sus reglas de foco (Safari no enfoca los botones al hacer clic). Antes de afirmar que algo anda en Safari o en un iPhone, probalo ahí.
- La nube no puede bajar Firefox ni WebKit (rechaza `cdn.playwright.dev`). La imagen oficial los trae; con la app levantada, desde la raíz: `docker run --rm --init --ipc=host --network host -e E2E_BROWSER=webkit -e E2E_BASE_URL=http://localhost:5173 -v "$PWD:/w" -w /w/e2e mcr.microsoft.com/playwright:v1.63.0-noble npx playwright test`.
- `@playwright/test` está fijado en **1.63.0**, la versión que trae el entorno de la nube. Con `PLAYWRIGHT_BROWSERS_PATH` definido, el script usa ese navegador y no descarga otro; al subir la versión hay que comprobar que siga funcionando ahí.

**Infra del front (T-009)**

`npm test` ejecuta `vitest run`, sin watch; `npm run test:coverage` agrega cobertura
v8 y verifica el umbral. `verify.sh --client` ya detecta el script `test` y ejecuta
la suite después de lint/build; la medición de cobertura se corre por separado.

Vitest y `@vitest/coverage-v8` están fijados en **5.1.2** (ambos iguales; piden Vite 6.4
o posterior), jsdom **31.2.0**, RTL **16.3.0** con su peer `@testing-library/dom`
**10.4.2**, jest-dom **6.9.1**, user-event **14.6.8** y MSW **2.15.0**. El
lockfile fija Vite **6.4.6** (T-024) y React/React DOM **18.2.0**. Fuentes:
[migración a Vitest 5](https://vitest.dev/guide/migration),
[RTL](https://testing-library.com/docs/react-testing-library/intro/) y
[MSW en Node](https://mswjs.io/api/setup-server/).

No subir jsdom a **31.3.0** con Vitest 5.1.2: `fetch` falla al mandar un `FormData` con un
archivo («Vitest cannot read the bytes of a jsdom Blob») y se rompe el test que cambia las
fotos en `PropertiesUpdateForm.test.jsx`. jsdom 31 pide Node 22.22.2, 24.15 o posterior.

Desde Vitest 4 la cobertura v8 cuenta sentencias del código y no líneas de texto: el
porcentaje no se compara con los anteriores a T-024. Con los mismos tests, el código previo
da 84,73 % con el método viejo y 73,43 % con el nuevo.

El [setup](../frontend/airbnb_clone/src/test/setup.js) carga jest-dom para Vitest,
usa jsdom y abre/cierra el servidor MSW. Después de cada caso limpia el DOM y
ambos storages y restablece los handlers; `restoreMocks` restaura los spies.
Importá `describe`, `it`, `expect` y `vi` desde `vitest`: no se habilitan globals de
test en ESLint. Para interacciones, usá `userEvent.setup()` y esperá sus acciones
con `await`; el componente puro de referencia no tiene controles interactivos.

Los [handlers](../frontend/airbnb_clone/src/test/msw/handlers.js) siguen
`GET /v1/api/property` → `PropertyResponse[]` y `Location` de `/v3/api-docs`,
obtenido el 2026-10-13 con configuración de tests y MySQL efímera. `Location.id`
es string, las categorías son enums y la API devuelve `imageIds`, el mismo
nombre que usan las cards y el detalle (T-012).
El caso 500 usa `application/problem+json` y conserva `undefined` como resultado
actual del cliente; la home muestra ese error con «Reintentar» (T-011).

`test.env` fija `VITE_API_URL` a `http://localhost:8080` para que los tests sean
independientes del entorno local. MSW usa `onUnhandledRequest: 'error'`: ningún
test necesita API, DB ni Docker. Para variar una respuesta en un caso, usá
`server.use(http.get(...))`; el setup restablece los handlers al terminar.

## 4. Reglas para todas las tareas

1. Los tests van **en el mismo PR** que el código.
2. **Bugfix = primero un test que falla** y reproduce el bug; después el fix.
3. **Caracterización antes de refactorizar o migrar** versiones.
4. **Prohibido** borrar, deshabilitar (`@Disabled`, `.skip`), debilitar asserts o bajar umbrales.
5. Deterministas: sin depender del orden, la hora (inyectar `Clock`), la red ni datos compartidos.

## 5. Cobertura como trinquete

Medir la base, fijar el umbral en ese valor redondeado hacia abajo y **no bajarlo nunca**; cada auditoría lo sube.

| Parte | Base | Umbral inicial | Meta |
|---|---|---|---|
| Back (línea) | 91,81 % (605/659, T-018; T-017: 88,25 %; T-008: 82,54 %; base T-007: 76,20 %) | **40 %** (JaCoCo en `verify`) | ≥ 70–80 % en servicios/dominio |
| Front (línea) | **1,65 % (54/3254, T-009)** | **1 %** (v8 en `npm run test:coverage`) | ≥ 70 % en lógica (services, hooks) |

Medir y comprobar la cobertura del back (desde `backend/`):

```bash
./mvnw -B clean verify
```

Reporte en `backend/target/site/jacoco/index.html`. JaCoCo 0.8.14 ejecuta `prepare-agent`, `report` y `check` (LINE / COVEREDRATIO / BUNDLE, sin exclusiones) en el ciclo Maven. El gate distingue un fallo de cobertura de un fallo de tests.

Medir el front desde `frontend/airbnb_clone/`: `npm run test:coverage`.
Reportes ignorados por Git y ESLint en `coverage/index.html` y
`coverage/coverage-summary.json`. `coverage.include` abarca **todo** `src/**/*.js`
y `src/**/*.jsx`, incluidos archivos sin tests; solo excluye tests y `src/test/`.
La base pequeña refleja la SPA todavía sin caracterizar: HostCardItem tiene
100 % (20/20) y `apiRequests.jsx` 11,34 % (32/282), con getAllProperties cubierto.
Ramas globales: 7,59 %; funciones: 2,27 %. El umbral global de líneas es
`floor(1,65) = 1`; no hay umbrales iniciales de ramas, funciones ni statements.
Se comprobó el rechazo con `npx vitest run --coverage --coverage.thresholds.lines=100`
(exit 1), sin modificar el umbral guardado, y luego la cobertura volvió a pasar.

## 6. Opcional

Mutation testing puntual en auditorías: PIT (`pitest-maven`) sobre `property/` y `security/`; Stryker en `services/`.

## Roadmap de testing (antes de cualquier migración)

1. ✅ T-002 · infra back: JaCoCo con umbral, Testcontainers, sin config manual, primer test de integración y de `@WebMvcTest`.
2. ✅ T-009 · infra front: Vitest + RTL + MSW + cobertura v8; sin migrar Vite ni React.
3. ✅ T-013 · infra E2E: Playwright + `scripts/e2e.sh` + job de CI.
4. 🤖 Caracterización: T-007 (propiedades) y una tarea por flujo crítico sin test (ver auditoría → Testing).
