# T-043 · Presentar el proyecto en el README
- Estado: Lista · Prioridad: P1 · Esfuerzo: S · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 4
- Rama: `docs/T-043-portfolio-docs` (desde `main` actualizado) · Depende de: T-035 a T-042 · Spec/ADR: —
- Revisa: 🧠 sesión nueva

## Por qué
El README es completo para quien instala, pero quien evalúa un portfolio mira unos segundos: hoy encuentra la explicación técnica antes que lo que el proyecto demuestra, y las capturas quedan al final. Además, van a quedar viejas con esta iteración.

## Objetivo
En la primera pantalla se entiende qué es, qué demuestra y cómo se ve; lo simulado está declarado.

## Alcance
- Incluye: arriba: una frase, imagen o GIF corto del recorrido reservar (hasta 3 MB) y enlaces a demo (si existe), arquitectura y video.
- «Qué demuestra»: decisiones técnicas con enlace al código o al ADR (permisos por rol, reservas sin superposición, MySQL real en los tests, punta a punta en CI, accesibilidad), sin adjetivos.
- «Qué está simulado»: el pago y, si se hace, la demo online.
- Quién hizo qué: el trabajo del equipo en 2023 y la retoma de 2026, con el uso de agentes dicho con claridad.
- Capturas nuevas a 1280 y 375 px; instalación detallada debajo, sin perder pasos.
- `CHANGELOG.md` y notas de `v0.2.0`, sin crear el tag.
- **No incluye:** publicar la versión ni traducir toda la documentación.

## Leer antes
- `README.md`, `CHANGELOG.md`, `docs/images/`, `docs/ROADMAP.md`

## Archivos previstos
- modificar: los anteriores, `docs/ARCHITECTURE.md` si quedó algo viejo · crear: `docs/releases/v0.2.0.md`

## Tests
- No hay tests nuevos; se comprueban los enlaces y los pasos.

## Criterios de aceptación
- [ ] Los pasos de la opción B funcionan desde un clon limpio
- [ ] Todos los enlaces relativos del README existen
- [ ] Cada afirmación de «Qué demuestra» enlaza a su evidencia
- [ ] `./scripts/verify.sh` pasa

## Notas de implementación  _(las completa quien implementa)_
- Pendiente.

## Resultado  _(al cerrar)_
- Pendiente.
