# AGENTS.md

Instrucciones para cualquier agente que llega sin contexto. Lo que cambia (salud, próximo paso, decisiones) está en `docs/STATUS.md`; la única cola es `docs/BACKLOG.md`.

## 1. Proyecto y mapa

Clon de Airbnb (No Country, 2023) para práctica y portfolio, no comercial: API Spring Boot + SPA React.

```
backend/                 API ("server")    → backend/AGENTS.md
frontend/airbnb_clone/   SPA ("client")    → frontend/airbnb_clone/AGENTS.md
e2e/                     pruebas de punta a punta (Playwright)
scripts/                 verify.sh (control de calidad) · e2e.sh · dev.sh · seed-demo.sh · create-admin.sh
docker-compose.yml       db (siempre) · server y client (profile app)
docs/                    STATUS · BACKLOG · tasks/ · agents/ · audits/ · adr/
```

## 2. Stack (versiones reales)

Java 21 · Spring Boot 4.2.1 con Tomcat 11 · Spring Security + jjwt 0.13.0 · Spring Data JPA (Hibernate, `ddl-auto=update`) · MySQL 8.4 · springdoc 3.3 · Maven Wrapper (Maven 3.9.5) · React 18.2 · Vite 6 · React Router 7 · Tailwind 3 + Material Tailwind · JavaScript (sin TS) · ESLint 8 · Node 24 (`.nvmrc`; funciona con 22.22.2 o posterior).

## 3. Comandos

| Qué | Comando (desde la raíz) |
|---|---|
| Control de calidad (build + lint + tests) | `./scripts/verify.sh` · `--server` · `--client`; detalle en `.verify-logs/` |
| Punta a punta (celular y escritorio) | `./scripts/e2e.sh` · `--keep` deja la app levantada; `E2E_BROWSER=firefox` o `webkit`, otro navegador; reporte en `e2e/playwright-report/` |
| Umbral de cobertura del front | `cd frontend/airbnb_clone && npm run test:coverage` |
| Desarrollo (DB + back + front) | `./scripts/dev.sh` (`Ctrl+C` corta; `--down` apaga la DB) |
| Todo en contenedores | `docker compose --profile app up -d --build --wait` |
| Usuarios y propiedades de demo | `./scripts/seed-demo.sh` → dueño `demo-owner@clonair.local` y huésped `demo-guest@clonair.local` / `Demo1234!` |
| Demo online en local (API simulada, sin back) | `cd frontend/airbnb_clone && npm run dev:demo` → http://localhost:5173/c15-33-ft-java-react/ |
| Usuario ADMIN (solo local) | `./scripts/create-admin.sh` → `demo-admin@clonair.local` / `Demo1234!` |
| Un test del back | `cd backend && ./mvnw -q test -Dtest='Clase#metodo'` |
| Un test del front | `cd frontend/airbnb_clone && npx vitest run <archivo>` |
| Un test de punta a punta (con la app levantada) | `cd e2e && npx playwright test tests/home.spec.ts` |

Los tests del back necesitan Docker corriendo (MySQL efímera). Los E2E también, y construyen las imágenes: en la nube con proxy, ver [TESTING](docs/TESTING.md) §3.

## 4. Cómo se trabaja

1. Leé `docs/STATUS.md` y `docs/BACKLOG.md`, y mirá los PR abiertos.
2. Primero lo que está en vuelo: cambios pedidos o PR sin revisar. Después, la primera tarea de la cola que no dependa de algo pendiente. Las 👤 son del dueño y no frenan la cola.
3. Implementá con [`docs/agents/implementer.md`](docs/agents/implementer.md): una rama y un PR por tarea, con tests y docs. En una falla, primero el test que la reproduce.
4. Otro agente revisa en una **sesión nueva** con [`docs/agents/reviewer.md`](docs/agents/reviewer.md). Un agente puede mergear el PR cuando esa revisión lo aprobó sobre su último commit y los checks están en verde; si falta algo de eso, no.
5. Si algo depende de una decisión del dueño, preguntá y seguí con otra tarea independiente.

Ejecutores: 🧠 modelo de frontera en la nube · 👤 dueño. Junie Lite es opcional (ver [SETUP](docs/SETUP.md)); no hace falta para avanzar. Sesiones largas y retomas: [`docs/agents/session.md`](docs/agents/session.md).

## 5. Configuración

- **Regla:** todo archivo de configuración con valores por entorno tiene su `.example` commiteado; el real está en `.gitignore`. Nunca leas ni commitees los reales.
- Back: `backend/src/main/resources/env.properties.example` → copiar a `backend/src/main/resources/env.properties` (**classpath**; en `backend/` no se lee).
- Front: `frontend/airbnb_clone/.env.example` → `frontend/airbnb_clone/.env`.
- Al agregar o renombrar una variable, en el mismo PR: `.example` (comentario + valor local válido), `docker-compose.yml`, tabla de `docs/SETUP.md` y README si cambia un paso.

## 6. Convenciones actuales del código

- Back: paquete por feature (`user`, `property`, `image`, `security`); controller → interfaz `XService` + `XServiceImp` → `JpaRepository`. Lombok (`@Data`, `@RequiredArgsConstructor`), DTOs como `record`. Referencia de capa: `property/PropertyController.java`, `property/PropertyServiceImp.java`. Detalle en `backend/AGENTS.md`.
- Front: componentes funcionales `.jsx` con `export const`, una carpeta por componente con `index.js`, llamadas a la API **solo** en `src/services/apiRequests.jsx`, Tailwind en `className`. Detalle en `frontend/airbnb_clone/AGENTS.md`.
- Tests: ver tabla de referencias en `docs/TESTING.md` §3.

## 7. Git

Rama principal: **`main`** (hasta T-031 se llamaba `development`; así figura en documentos históricos). Ramas `<tipo>/T-NNN-slug`, Conventional Commits en inglés con `Refs: T-NNN`, squash. Detalle y PR apilados: [CONTRIBUTING](CONTRIBUTING.md).

## 8. Límites

- No commitear ni pushear a la rama principal, no usar force push, no mergear sin revisión independiente aprobada y checks en verde (§4).
- No leer ni subir `.env` ni `env.properties`; no poner secretos en docs, PR ni chats.
- No borrar, deshabilitar ni debilitar tests, ni bajar umbrales.
- No tocar versiones mayores, esquema ni datos de la base, seguridad, CI, `docker-compose.yml`, deploy ni configuración de producción sin una tarea que lo pida.
- No probar fallas de seguridad fuera del entorno local.
- Nada de arreglos de paso: lo que aparezca va a Backlog.

## 9. Trampas del entorno

- `env.properties` en la ruta equivocada → `Failed to parse the host:port pair 'localhost:${DB_PORT}'`.
- Errores API: `application/problem+json` con 400 (request inválido), 401 (autenticación), 403 (permiso), 404 (no encontrado), 409 (conflicto), 500 (interno sin detalles). Usá las excepciones de `common/error`; no devuelvas errores a mano en controllers.
- Health público: `GET /actuator/health` → 200 + `{"status":"UP"}`. Es el probe de compose y dev.sh; Swagger sigue en `/v3/api-docs`.
- El front usa `VITE_API_URL` con prefijo `/v1/api` desde T-004; default local `http://localhost:8080`.
- `docs/audits/` y `docs/archive/` son historia: leelos solo si la tarea los enlaza.
- Nube con proxy: Docker Hub o Maven pueden dar 429 y `docker build` puede fallar con `PKIX path building failed`. Ver [SETUP](docs/SETUP.md) → Docker en la nube.
