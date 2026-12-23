# T-015 · Rotar el secreto JWT en todo entorno que lo haya usado
- Estado: Hecha (sitio viejo apagado, según informó el dueño el 2026-12-22) · Prioridad: P0 · Esfuerzo: S · Ejecuta: 👤 dueño
- Fase: P0 Estabilizar
- Rama: — · Depende de: T-001 mergeada · Spec/ADR: [0003](../adr/0003-jwt-stateless-auth.md)
- Revisa: —

T-001 mergeada en [PR #4](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/4) con squash `63e5bc2` el 2026-10-10 (hora de Buenos Aires). Dependencia satisfecha; pendiente confirmar con el dueño si existe deploy activo y ejecutar los pasos de esta tarea.

## Por qué
🔴 S-1: el secreto de firma estuvo commiteado desde dic-2023 (`JwtService.java:28` en el historial). Borrarlo del código (T-001) no alcanza: sigue en el historial de git y cualquiera puede forjar tokens para un deploy que lo use.

## Pasos
1. Averiguar si el deploy anterior (back en Render o en la VPS que usa el front; front en Vercel) sigue activo. Si lo está, el dueño decidió apagarlo (2026-12-22); los pasos 2 a 4 son solo por si cambia de idea. Si **no** hay deploy activo: marcar esta tarea como hecha con esa nota (el secreto viejo queda inservible; **nunca reutilizarlo**).
2. Si hay deploy activo: generar un secreto nuevo **en tu máquina**:

```bash
openssl rand -base64 32
```

3. Cargarlo como variable/secreto `JWT_SECRET` en el proveedor (y `JWT_EXPIRATION=86400000`), redeployar con la versión que incluye T-001. Todos los tokens viejos dejan de valer (los usuarios vuelven a loguearse).
4. Si la base de producción usaba credenciales que alguna vez estuvieron en un archivo compartido, rotarlas también.
5. No pegues el secreto en issues, PRs, docs ni chats.

## Criterios de aceptación
- [x] Deploy activo: un token firmado con el secreto viejo devuelve 401/403 en producción · o: nota «apagado» o «sin deploy activo» con fecha
- [x] `docs/STATUS.md` → "Pendiente del dueño" actualizado

## Resultado
- Fecha: 2026-12-22 · Notas: «apagado». El dueño informó que el sitio viejo ya no está activo; no se comprobó contra el proveedor. El secreto viejo sigue en el historial público: **nunca reutilizarlo**. Si se vuelve a publicar, generar uno nuevo con los pasos 2 y 3.
