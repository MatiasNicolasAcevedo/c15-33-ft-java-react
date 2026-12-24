# 0002 · Camino de migración de versiones

- Estado: Aceptado · Fecha: 2026-10-10 · Decide: 🧠 (auditoría T-000)

## Contexto
Boot 3.2.0 (sin soporte OSS desde fines de 2024), jjwt 0.11, Vite 5, React 18, ESLint 8 (EOL), 24 vulnerabilidades npm. No hay red de tests (16,8 % de líneas, 0 en el front).

## Decisión
1. **Primero la red de tests (P0):** T-002, T-009, T-013 y caracterización de los flujos críticos.
2. **Back, en PRs separados (P1):** Boot 3.2 → 3.5.x (resolver deprecaciones) → Java 21 → Boot 4.x con OpenRewrite (`rewrite-maven-plugin`, receta `UpgradeSpringBoot_4_0`) revisado a mano; jjwt 0.13 en su propio PR. Java 25 después de Boot 4.
3. **Front, en PRs separados (P1):** `npm audit fix` (sin `--force`) → ESLint 9 flat config → Vite 8 → React 19 → React Router 7 → Tailwind 4 (evaluar Material Tailwind, que no lo soporta).
4. Cada paso: `verify.sh` y E2E en verde, cobertura que no baja.

### Actualización (2026-12-24, T-048)
- Hecho el paso 3.2 → 3.5.16. Esa versión es [la última gratuita de 3.5](https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now/): el back sigue sin soporte, y las fallas nuevas de esa línea solo se corrigen con soporte pago.
- Por eso conviene pasar a Boot 4 antes que a Java 21: [Boot 4 pide Java 17 o posterior](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide). El destino sería 4.1 o 4.2, porque 4.0 pierde el soporte gratuito el 2026-12-31. Falta revisarlo al refinar esa tarea.

### Actualización (2026-12-24, T-050)
- Hecho el paso 3.5.16 → 4.2.1. Se eligió 4.2 porque tiene el [soporte gratuito más largo](https://api.spring.io/projects/spring-boot/generations): hasta el 2027-12-31, contra 2027-07-31 de 4.1 y 2026-12-31 de 4.0. Sigue pidiendo Java 17 o posterior.
- Se hizo a mano, sin OpenRewrite: eran pocos archivos y la receta apunta a 4.0. Siguen Java 21 y jjwt 0.13, cada uno en su PR.

### Actualización (2026-12-24, T-051)
- Hecho el paso Java 17 → 21, con [parches gratuitos de Temurin hasta 2031 por lo menos](https://adoptium.net/support/) (17: enero de 2029). No se fue directo a 25 para cambiar un escalón por vez; queda en el Backlog.

## Alternativas
- Saltar directo a Boot 4: demasiados cambios juntos (Security 7, Jackson 3, starters) sin tests.
- Reescribir el front: fuera de alcance; el valor de portfolio está en terminarlo.

## Consecuencias
- P1 son ~10 PRs chicos, casi todos 🧠 (versiones mayores); los minor/patch los toma Dependabot.
