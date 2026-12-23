# T-027 · Corregir accesibilidad y uso en celular
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `fix/T-027-accessibility-mobile` · Depende de: T-011, T-020, T-021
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
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] axe (WCAG 2 A y AA) sin críticas ni serias en home, detalle, login, registro, alta y cuenta, a 375 y 1280
- [ ] Registro completo solo con teclado

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
