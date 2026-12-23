# T-027 · Corregir accesibilidad y uso en celular
- Estado: En revisión · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-d6exat` (la que asignó el entorno, en lugar de `fix/T-027-accessibility-mobile`) · Depende de: T-011, T-020, T-021
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), U-8. axe encontró en 375 y 1280: enlace del logo y botón de búsqueda móvil sin nombre, campos y listas del alta sin etiqueta, contraste bajo y roles de menú anidados. En 375 px «Registrarse» está oculto y el acceso alternativo es un `<span>` que no se puede usar con teclado.

## Objetivo
Las pantallas principales sin fallas críticas ni serias de axe y usables con teclado y celular.

## Alcance
- Incluye: nombres accesibles, etiquetas, contraste, foco en diálogos y al tocar «Reintentar» en la home (hoy el botón se desmonta y el foco se pierde), registro visible en celular; página de error distinta para «no existe» y «algo falló»; imagen de error y de viajes sin hosts externos.
- **No incluye:** rediseño visual, modo oscuro.

## Leer antes
- `frontend/airbnb_clone/src/components/navbar/NavBar.jsx`
- `frontend/airbnb_clone/src/components/forms/Forms.jsx`
- `frontend/airbnb_clone/src/components/property/PropertyRegister.jsx`
- `frontend/airbnb_clone/src/components/error404/Error404.jsx`

## Tests
- RTL por rol y nombre accesible en navbar, login y alta.
- axe en los E2E de T-013 si ya está mergeada; si no, en tests de componentes.

## Criterios de aceptación
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 300 tests del back y 149 del front en verde, con T-013, T-026 y T-030 incorporadas; el front sube de 84,73 % a 92,22 % y el back no cambió
- [x] axe (WCAG 2 A y AA) sin críticas ni serias en home, detalle, login, registro, alta y cuenta, a 375 y 1280. Evidencia: axe-core 4.14.1 en Chromium con la API real, 0 fallas en 18 pantallas y estados por ancho (antes, 47 en 375 y 40 en 1280 sumando reglas por pantalla)
- [x] Registro completo solo con teclado. Evidencia: Chromium con la API real en ambos anchos, desde «Iniciar Sesión» → «Registrate», como propietario y con teléfono; además, el test de `Forms.test.jsx`

## Notas de implementación
- Sin el arreglo fallan 35 de 90 tests, más `ErrorPage.test.jsx`, que no cargaba porque el componente no existía. Parte de los 35 son tests anteriores que ahora buscan por etiqueta o por el texto nuevo de las fotos.
- **Lista de países (y las del alta):** con el teclado, el `Select` de Material Tailwind elegía otra opción («Arg» → «Antigua and Barbuda»), cerrado mostraba un valor que el formulario no recibía, y Escape cerraba todo el diálogo. Se reemplazó por una lista nativa (`shared/SelectField`).
- **Login y registro** son un solo diálogo: con dos, al pasar de uno a otro el foco quedaba en la página, detrás del diálogo.
- El aviso «Existen campos incompletos» quedaba un cambio atrasado y podía impedir enviar el registro ya completo.
- **Contraste:** `tailwind.config.js` oscurece los tonos que no llegaban a 4,5:1. Los botones de color dejan el degradado, que axe no mide y cuyo extremo claro no llegaba.
- axe corre en los tests de componentes (`src/test/axe.js`) y, con contraste y anchos reales, en los E2E (`accessibility.spec.ts`), que entraron con T-013 durante la tarea.
- El job `client` falló una vez en GitHub (commit 6571988), sin reporte accesible desde la nube. Causa probable, no confirmada: el test de registro con teclado no esperaba el foco inicial del diálogo, que podía pisar el paso siguiente; esa carrera apareció después en local y el test ahora lo espera.
- La revisión encontró que al cerrar login o registro con Escape se perdía el foco, por `autoFocus`: el diálogo ya no encontraba el botón que lo abrió. Ahora el foco se pasa a mano solo al cambiar de formulario.
- Los E2E detectaron que la cabecera fija tapaba el menú de la cuenta abierto; `index.css` lo pone por encima.
- En celular, «Registrarse» e «Iniciar Sesión» pasan a una segunda fila de la barra.
- No se probó con un lector de pantalla real ni en un teléfono físico.

## Resultado
- [PR #32](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/32) · Qué cambió: pantallas principales sin fallas graves de axe, usables con teclado y en celular; página de error según el caso; imágenes propias · Pendientes → Backlog, «De T-027»
