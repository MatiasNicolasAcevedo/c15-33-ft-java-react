# frontend/airbnb_clone/AGENTS.md

Solo lo específico del front. Lo general está en el [AGENTS.md raíz](../../AGENTS.md).

## Comandos (desde `frontend/airbnb_clone/`)

- `npm ci` · `npm run dev` (http://localhost:5173) · `npm run build` · `npm run lint` · gate: `../../scripts/verify.sh --client`.
- Tests: `npm test` · cobertura v8 y umbral: `npm run test:coverage` · un archivo: `npx vitest run src/components/shared/HostCardItem/HostCardItem.test.jsx`.
- Config: `.env` (copia de `.env.example`), variables `VITE_*`. No la leas ni la commitees.

## Convenciones actuales

- Componentes funcionales `.jsx` con `export const Nombre = (...) => {}`; una carpeta por componente (`components/cards/DetailCardHead/DetailCardHead.jsx` + `index.js` que re-exporta).
- Rutas: todas en `src/routes/Routes.jsx` (`createBrowserRouter`, hijas de `Root`), con `screen(ruta, import, acceso)`, que descarga la pantalla recién al abrirla. Importá su archivo, no un `index.js`. Si no es pública, `acceso` lleva las props de `ProtectedRoute` (`role: "OWNER"` o `"ADMIN"`; `notFor: "ADMIN"`, cualquiera menos ese; vacío, cualquier sesión), con su fila en la matriz de `docs/ARCHITECTURE.md` y en `Routes.test.jsx`.
- Diálogos y menú de la portada o el encabezado: se descargan al abrirlos, con `shared/OnDemandDialog` (o `src/hooks/useOnDemand.js`). Referencias: `filters/Filters.jsx`, `forms/AuthDialog.jsx` (ingreso y registro; no importes `Forms.jsx` directo) y `navbar/AccountMenu.jsx`. Un `Dialog` o `Menu` importado directo desde ahí vuelve a sumar unos 90 kB comprimidos a la carga inicial.
- API: **todas** las llamadas en `src/services/apiRequests.jsx` (`fetch`, token en `localStorage`). Los componentes no llaman a `fetch` directo.
- Error por campo: en un 400, `ApiError.errors` trae el motivo de cada campo; se muestra con `shared/FieldError` y `src/hooks/useInvalidFocus.js` lleva el foco al primero. Referencia: `user/PersonalInfoForm`.
- Fotos: `getImageUrl(id)` de `src/services/config.js`, nunca la URL armada a mano. Si cambia un pedido o una regla de la API, actualizá también `src/demo/demoApi.js`, que la simula en la demo online.
- Pantallas que cargan datos: `src/hooks/useLoad.js` + `LoadingState` y `LoadError` de `components/shared`; la función de `apiRequests.jsx` tiene que lanzar `ApiError`. Los datos se piden con el id de la URL o de la sesión, nunca por `location.state`.
- Resultados: las tres rutas `/filtered-*` solo arman título, filtros y condición; la pantalla es `filteredProperties/SearchResults.jsx`. Las tarjetas, `shared/PropertyGrid`.
- Países: la base guarda el nombre en inglés; para mostrarlo, compararlo o listarlo, `components/countries/countryNames.js` (`placeText`, `countryLabel`, `countryOptions`).
- Textos de los enums de la API (tipo, ambiente, servicios): solo en `components/property/propertyOptions.js`.
- Alta y edición de una propiedad: un solo formulario, `components/property/PropertyForm.jsx`; la portada y el orden de las fotos, `PhotoOrder.jsx`.
- Tabla que en celular se ve como tarjetas: `components/admin/AdminPanel.jsx`, con los roles de ARIA puestos a mano.
- Reservas: reglas de fechas y formatos en `components/reservation/reservationDates.js` y `reservationText.js`; las fechas son textos `AAAA-MM-DD`, sin librería.
- El encabezado es fijo: lo que recibe el foco por código lejos del principio lleva `scroll-mt-60`, para no quedar detrás.
- Desplazamiento: `ScrollRestoration` en `Root` + `src/hooks/useLateScrollRestoration.js`, que repite la posición cuando llegan los datos. Qué posición corresponde a cada página: `src/routes/scrollPosition.js`.
- Marca: `shared/Logo` y `components/footer`; el dibujo está solo en `public/favicon.svg`. Cada pantalla define su título con `useTitle("…")` de `src/hooks/useTitle.js`, antes de cualquier `return`.
- Confirmar un borrado: `ConfirmDeleteDialog` de `components/shared`, uno solo por pantalla y fuera de las filas; con uno por fila se abren todos y se borra otro.
- Estado de sesión: `src/context/authContext.jsx` (`useAuth()` → `user`, `isAdmin`, `isOwner`). Después de guardar el perfil, `updateSessionUser(perfil)` actualiza el saludo.
- Estilos: Tailwind en `className` + componentes de `@material-tailwind/react`; íconos FontAwesome. Ese import va a `src/materialTailwind.js` (alias de `vite.config.js`): un componente de la librería que todavía no se usa se agrega ahí.
- Accesibilidad (T-027): listas con `shared/SelectField` (no el `Select` de Material Tailwind, que falla con el teclado); enlaces con aspecto de botón con `shared/ButtonLink` (nunca `<Link><Button>`); `Input` con `id` + `labelProps={{ htmlFor }}`; `Dialog` con `aria-label`; al enviar, `aria-disabled` en lugar de `disabled` para no perder el foco; «Reintentar» con `src/hooks/useRetryFocus.js`.
- Indentación mayormente 2 espacios (hay archivos con 4: respetá el del archivo que tocás).
- Referencia de componente: `components/shared/HostCardItem/HostCardItem.jsx` (simple) y `components/shared/CardContainer/CardContainer.jsx` (con datos de la API).
- Referencias de tests: `components/shared/HostCardItem/HostCardItem.test.jsx` (RTL), `components/shared/CardContainer/CardContainer.test.jsx` (pantalla con datos de la API) y `services/apiRequests.test.js` (MSW). Setup y handlers en `src/test/`; para abrir una URL con el router real, `openPage` de `src/test/openPage.jsx`; importá las funciones desde `vitest`, sin globals. Ver [TESTING](../../docs/TESTING.md) §3/§5.

## Cuidado

- Archivos largos (leé por rangos): `components/forms/Forms.jsx` (529), `components/admin/AdminPanel.jsx` (392), `components/property/PropertyForm.jsx` (243), `services/apiRequests.jsx` (311).
- No abras `package-lock.json` ni `dist/`.
- T-004 alineó las rutas con `/v1/api` y la base configurable. Imágenes (T-012): la API devuelve `imageIds`, puede venir vacío, y la URL es `${API_URL}/img/${id}`.
