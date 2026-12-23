# Roadmap

Las tareas y su orden están solo en [BACKLOG](BACKLOG.md). Acá, qué significa terminar cada etapa.

## `v0.1.0` · Cierre para portfolio

| Iteración | Se termina cuando |
|---|---|
| 1 · Usable y segura en local | registrar, publicar con foto, ver, compartir y borrar funcionan a 375 y 1280 px; ningún hallazgo 🔴 abierto; T-015 resuelta |
| 2 · Calidad automática | `server` y `client` en verde y obligatorios en la rama principal (T-014); sin altas ni críticas de npm que se arreglen sin cambios mayores; la API valida lo que recibe |
| 3 · Presentable | editar propiedades guarda los cambios, pantallas por rol, E2E en CI, axe sin fallas críticas ni serias en las pantallas principales, README probado desde cero, versión publicada |

Cada iteración deja el proyecto en un estado en el que se puede frenar.

## `v0.2.0` · Lista para portfolio

La iteración 4 se termina cuando un visitante puede buscar, reservar (sin pago, y dicho a la vista), ver su viaje y editar su perfil a 375 y 1280 px, y el README lo muestra en la primera pantalla.

## Después, si se retoma

- **Actualizar** ([ADR 0002](adr/0002-migration-path.md)): Spring Boot 3.5 o posterior, Java 21, React 19, Flyway.
- **Completar:** imágenes fuera de la base, paginación.
- **Publicar:** la app completa en internet (la [demo online](tasks/T-044-online-demo.md) simula la API), con límite de intentos de login y token en cookie `HttpOnly`.
