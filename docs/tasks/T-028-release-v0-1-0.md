# T-028 · Preparar la versión v0.1.0 para portfolio
- Estado: Hecha (PR #37 mergeado) · Prioridad: P1 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-23, 301 tests del back y 171 del front en verde; el front sube de 89,26 % a 90,35 %. El back queda igual, 92,50 % (567 de 613 líneas; antes 92,51 %, 568 de 614): se quitó una línea cubierta y ninguna perdió su test
- [ ] README seguido al pie de la letra desde un clon limpio, opciones A y B, con salida anotada. Opción B: cumplida, salida en Notas. Opción A: funciona, pero en la nube solo con el certificado y el proxy agregados a una copia de los Dockerfiles; el job `e2e` de GitHub construye esos Dockerfiles sin cambios
- [x] Ninguna pantalla muestra datos inventados como reales. Evidencia: `/trips` y «Reservar» ya no están, y «Información personal» no simula guardar; `Routes.test.jsx`, `DetailContainerCard.test.jsx`, `PersonalInfoForm.test.jsx` y `demo.spec.ts`
- [x] CI en verde en la rama principal. Evidencia: 2026-12-23, [ejecución 51432865301](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/actions/runs/51432865301) sobre `main` (26008df)

## Notas de implementación
- **Reservas:** se borró el código simulado en lugar de esconderlo; queda en el historial. Se quitó también «Total», que repetía el precio por noche.
- **Perfil:** «Guardar cambios» mostraba «¡Campo actualizado!» aunque la API no tiene ese endpoint. No estaba en el alcance, pero sí en el objetivo («no encuentra funciones que simulan funcionar»): la pantalla queda de solo lectura.
- **Tests reemplazados:** salen los de pantallas que ya no existen (`/trips` por rol, viajes) y el de editar un campo del perfil con teclado. En su lugar se comprueba que esas funciones no se ofrecen. Los cuatro tests nuevos fallaban antes del cambio.
- **Licencia:** Swagger declaraba «Apache 2.0» y versión 1.0.0, valores de ejemplo; ahora dice MIT y 0.1.0.
- **Datos de demo:** cuatro propiedades con ilustraciones hechas para el proyecto. `seed-demo.sh` las reconoce por el título; la segunda corrida informa `0 creadas, 4 ya existían`.
- **Opción B, salida:** `Container clonair-db-1 Healthy` · `Started BackApplication in 5.502 seconds` · `{"status":"UP"}` y `200` · `4 creadas, 0 ya existían` · `✅ login demo OK` · `Local: http://localhost:5173/` · 18 tests de punta a punta en verde contra ese entorno.
- **Opción A, salida:** `clonair-db-1`, `clonair-server-1` y `clonair-client-1` `Healthy` · `4 creadas, 0 ya existían` · `✅ login demo OK` · front, health y Swagger 200 · 18 tests de punta a punta en verde.
- **Nombre de la rama:** los pasos se probaron clonando sin indicar rama, así que no dependen de que se llame `main`.
- No se crea el tag ni la versión: comando y pasos en `docs/releases/v0.1.0.md`.

## Resultado
- [PR #37](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/37) · Qué cambió: la app solo muestra lo que funciona, datos y capturas de demo propios, README probado, licencia MIT, CHANGELOG y borrador de notas · Pendientes → publicar la versión (dueño) y Backlog, «De T-028»
