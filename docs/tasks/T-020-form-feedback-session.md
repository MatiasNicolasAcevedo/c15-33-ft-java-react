# T-020 · Mostrar errores reales en los formularios y conservar la sesión
- Estado: Lista · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `fix/T-020-form-feedback-session` · Depende de: T-010, T-031
- Revisa: 🧠 sesión nueva + 👤

## Por qué
Evidencia: [auditoría 2026-12-22](../audits/2026-12-22-closeout.md), U-3 a U-5. `apiRequests.jsx` se traga los errores: con contraseña incorrecta el diálogo se cierra sin mensaje; al enviar vacío el alta de propiedad la API da 400 y la pantalla dice «¡Propiedad Registrada!»; al recargar se pierde el usuario aunque el token siga guardado.

## Objetivo
Cada formulario informa éxito solo si la API respondió bien, muestra el motivo si falló, y la sesión sobrevive a una recarga.

## Alcance
- Incluye: `login`, `register` y `submitProperty` devuelven o lanzan el error; mensajes accesibles (`role="alert"`) para 400, 401, 409 y red caída; restaurar el usuario desde el token al iniciar y limpiarlo si venció; iniciar sesión tras registrarse.
- **No incluye:** token en cookie `HttpOnly`, cliente HTTP único, rediseño de formularios, rutas por rol (T-026).

## Leer antes
- `frontend/airbnb_clone/src/services/apiRequests.jsx` y su test
- `frontend/airbnb_clone/src/components/forms/Forms.jsx` (login y registro)
- `frontend/airbnb_clone/src/components/property/PropertyRegister.jsx` (`sendPropertyInfo`)
- `frontend/airbnb_clone/src/context/authContext.jsx`

## Tests
- **Primero los tests que fallan** (RTL + MSW): login 401 → mensaje visible y diálogo abierto; alta 400 → no aparece «¡Propiedad Registrada!».
- Registro 409 → «ya existe una cuenta».
- Con token guardado y válido, al montar la app se ve el usuario; con 401, se limpia.

## Criterios de aceptación
- [ ] `./scripts/verify.sh` pasa y la cobertura no baja
- [ ] En el navegador: login incorrecto muestra error, alta vacía no muestra éxito y recargar conserva la sesión (capturas 375 y 1280)

## Notas de implementación
- Hecho: … · Pendiente: … · Próximo paso: …

## Resultado
- PR: #N · Qué cambió: … · Pendientes → …
