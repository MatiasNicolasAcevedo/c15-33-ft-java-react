# T-028 · Preparar la versión v0.1.0 para portfolio
- Estado: En curso · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 3
- Rama: `claude/project-thread-barzuo` (la que asignó el entorno, en lugar de `docs/T-028-release-v0-1-0`) · Depende de: todas las anteriores, T-014 y T-015
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Es el cierre: el README todavía muestra capturas de 2023, la reserva y «mis viajes» son simulados y no hay ninguna versión publicada.

## Objetivo
Alguien que llega al repo entiende qué es, lo levanta en minutos y no encuentra funciones que simulan funcionar.

## Alcance
- Incluye: datos de demo (3 o 4 propiedades con imágenes propias) en `seed-demo.sh`; ocultar reservas y viajes simulados (decisión del dueño, 2026-12-22); capturas nuevas en `docs/images/`; README probado desde cero en las opciones A y B; licencia MIT (`LICENSE` y sección del README; el equipo la aceptó, según confirmó el dueño el 2026-12-22); `CHANGELOG.md`; borrador de notas.
- **No incluye:** demo online, funciones nuevas; el tag lo crea el dueño o el agente con su pedido explícito.

## Leer antes
- `README.md`
- `docs/STATUS.md` → Decisiones del dueño
- `frontend/airbnb_clone/src/components/user/TripsUser/TripsUser.jsx` y `frontend/airbnb_clone/src/components/cards/DetailCardReservation/`

## Tests
- `seed-demo.sh` corre dos veces sin duplicar datos.
- E2E completos sobre los datos de demo.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] README seguido al pie de la letra desde un clon limpio, opciones A y B, con salida anotada
- [ ] Ninguna pantalla muestra datos inventados como reales
- [ ] CI en verde en la rama principal

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
