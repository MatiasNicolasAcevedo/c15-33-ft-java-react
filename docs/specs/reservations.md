# Spec · Reservas
- Estado: Aprobada por el dueño en su objetivo (2026-12-23); los detalles los definió el agente · Autor: 🧠 · Fecha: 2026-12-23 · ADR: —

## Problema
Sin reservas, el clon no tiene su recorrido principal. Las fechas, los permisos y la disponibilidad son reales; **solo el pago es simulado**: no existe y la app lo dice.

## Historias
- Como huésped quiero reservar fechas libres y ver mis viajes, para planificar.
- Como huésped quiero cancelar un viaje que todavía no empezó.
- Como visitante quiero saber qué fechas están ocupadas antes de iniciar sesión.

## Diseño

### Datos
`Reservation`: `id`, `guest` (User), `property`, `checkIn` y `checkOut` (fechas sin hora), `guests`, `nightlyPrice` y `total` (copiados al reservar: un cambio de precio posterior no los toca), `status` (`CONFIRMED` | `CANCELLED`), `createdAt`. Tabla nueva; Hibernate la crea y no cambia las que existen.

### Endpoints (`/v1/api`)

| Endpoint | Quién | Respuesta |
|---|---|---|
| `POST reservation` `{propertyId, checkIn, checkOut, guests}` | USER, y OWNER si la propiedad no es suya | 201 con la reserva |
| `GET reservation/mine` | quien inició sesión, salvo ADMIN | 200, por `checkIn` ascendente, con título, ciudad, país y primera foto |
| `DELETE reservation/{id}` | el huésped de esa reserva | 204; pasa a `CANCELLED`, no borra la fila. Repetirla también da 204 |
| `GET property/{id}/reserved-dates` | público | 200 con `[{checkIn, checkOut}]` de las confirmadas que no terminaron, **sin datos del huésped** |

### Reglas
1. `checkOut` es posterior a `checkIn`; entre 1 y 30 noches; `checkIn` hasta 365 días adelante.
2. `checkIn` no está en el pasado. «Hoy» se calcula en UTC−12, para no rechazar el día local de nadie.
3. `guests` va de 1 a la cantidad de camas, la misma regla que usa la búsqueda.
4. Dos reservas confirmadas no se superponen: hay choque si `checkIn < otra.checkOut` y `checkOut > otra.checkIn`. Salir y entrar el mismo día está permitido.
5. La comprobación y el guardado van en una transacción que bloquea la fila de la propiedad (`PESSIMISTIC_WRITE`), para que dos pedidos simultáneos no reserven lo mismo.
6. Se cancela solo antes del `checkIn`.
7. Borrar una propiedad o un usuario borra sus reservas, igual que hoy borra lo demás.

### Errores (`application/problem+json`)

| Caso | Código |
|---|---|
| Fechas, noches o huéspedes inválidos | 400 con `errors` por campo |
| Sin sesión | 401 |
| ADMIN, propiedad propia o reserva ajena | 403 |
| Propiedad inexistente o inactiva; reserva inexistente | 404 |
| Fechas ocupadas; cancelar un viaje que ya empezó | 409 |

## Criterios de aceptación
- [ ] **API** · Reservar fechas libres da 201 y el total es noches × precio
- [ ] **API** · Fechas superpuestas dan 409; contiguas, 201; las de una reserva cancelada quedan libres
- [ ] **API** · Dos pedidos simultáneos por las mismas fechas: un 201 y un 409
- [ ] **API** · Cada fila de la tabla de errores tiene su test
- [ ] **API** · Las fechas ocupadas se leen sin sesión y no dicen quién reservó
- [ ] **App** · Buscar, reservar, ver el viaje y cancelarlo funciona a 375 y 1280 px (punta a punta)
- [ ] **App** · Antes de confirmar se lee que no se cobra nada

## Fuera de alcance
Pagos, aprobación del anfitrión, reservas recibidas, reseñas, mails y precios por temporada.

## Tareas derivadas (en orden)
- [T-038](../tasks/T-038-reservations-api.md) · API
- [T-039](../tasks/T-039-reservations-ui.md) · App
