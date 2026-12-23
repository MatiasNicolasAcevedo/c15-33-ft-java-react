# T-039 · Reservar y ver «Mis viajes» en la app
- Estado: Hecha (PR #48 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `claude/project-thread-vrpsz3` (la que asignó el entorno, en lugar de `feat/T-039-reservations-ui`) · Depende de: T-036, T-037, T-038 · Spec/ADR: [spec de reservas](../specs/reservations.md)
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja; `npm run test:coverage` pasa → 409 tests del back y 309 del front; líneas del front de 92,22 % en `main` a 93,01 %, con Node 24
- [x] El aviso de que no se cobra se ve antes de confirmar → arriba del botón; `ReservationCard.test.jsx` y `reservation.spec.ts`
- [x] Reservar fechas ya ocupadas muestra el motivo y no pierde lo elegido → `ReservationCard.test.jsx`, antes de enviar y con el 409 de la API
- [x] El job `e2e` pasa en GitHub → en verde sobre `cb5af6b`; se vuelve a comprobar en el commit que se mergea
- [x] Probado en el navegador a 375 y 1280 px con los datos de demo, con capturas en el PR → 40 de 40 pruebas de punta a punta contra `dev.sh`

## Notas de implementación
- `DetailCardPrice` se reemplazó por `ReservationCard`, que incluye el precio.
- El dueño se reconoce pidiendo sus propiedades (`GET property/user/{id}`): `user.propertyIds` queda viejo si publicó algo después de entrar, y la API no publica quién es el dueño.
- Después de iniciar sesión desde «Reservar» no se reserva solo: la persona vuelve a la tarjeta con lo elegido y confirma.
- `ProtectedRoute` suma `notFor`, porque «Mis viajes» es para cualquier sesión menos ADMIN.
- «Próximos» incluye el viaje en curso, hasta el día de salida. Cancelar depende solo de `cancellable`.
- En celular la confirmación quedaba detrás del encabezado fijo: se corrigió con `scroll-mt-60` y lo comprueba `reservation.spec.ts`.
- `demo.spec.ts` y `Routes.test.jsx` comprobaban que no hubiera reservas ni `/trips`: ahora comprueban lo contrario.

## Resultado
- Qué cambió: reservar desde el detalle, «Mis viajes», avisos de borrado y un viaje en los datos de demo · Pendientes → ninguno
