# T-039 · Reservar y ver «Mis viajes» en la app
- Estado: Lista · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `feat/T-039-reservations-ui` (desde `main` actualizado) · Depende de: T-036, T-037, T-038 · Spec/ADR: [spec de reservas](../specs/reservations.md)
- Revisa: 🧠 sesión nueva

## Por qué
Completa T-038: sin pantallas, las reservas no se ven. El recorrido buscar, elegir fechas, reservar y ver el viaje es el que un reclutador va a probar.

## Objetivo
Un huésped reserva desde el detalle, ve su viaje en «Mis viajes» y lo puede cancelar.

## Alcance
- Incluye: tarjeta de reserva en el detalle: fechas, huéspedes, noches, total y «Reservar», con el aviso «Demo: no se cobra nada».
- Fechas con `<input type="date">`; las ocupadas se listan junto a los campos y se avisa antes de enviar. Quitar `react-date-range` y `date-fns`, que no se usan.
- Sin sesión, «Reservar» abre el inicio de sesión y conserva lo elegido. El dueño y ADMIN ven un aviso en lugar del botón.
- `/trips` («Mis viajes»): próximos, pasados y cancelados, con cancelación confirmada, estado vacío, carga y error. Entrada en el menú y en la cuenta.
- `seed-demo.sh` crea una reserva futura para `demo-guest` (el usuario lo crea T-037).
- La confirmación para borrar una propiedad o un usuario avisa que también se borran sus reservas.
- **No incluye:** calendario propio, pagos, reseñas ni una pantalla de reservas recibidas para el anfitrión.

## Leer antes
- [`docs/specs/reservations.md`](../specs/reservations.md)
- `frontend/airbnb_clone/AGENTS.md`
- `frontend/airbnb_clone/src/components/cards/DetailCardPrice/`, `frontend/airbnb_clone/src/components/shared/ConfirmDeleteDialog/`

## Archivos previstos
- crear: `components/reservation/`, `components/user/Trips/` · modificar: detalle, `Routes.jsx` y su matriz, `apiRequests.jsx`, menú, `package.json`, `e2e/tests/demo.spec.ts` (hoy comprueba que no haya reservas)

## Tests
- RTL + MSW: total por noches, fechas inválidas y ocupadas, cada error de la API con su mensaje, sesión vencida, cancelar.
- Punta a punta a 1280 y 375 px: entrar como huésped, reservar, ver el viaje y cancelarlo. axe en `/trips`.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa
- [ ] El aviso de que no se cobra se ve antes de confirmar
- [ ] Reservar fechas ya ocupadas muestra el motivo y no pierde lo elegido
- [ ] El job `e2e` pasa en GitHub
- [ ] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
