# T-020 · Mostrar errores reales en los formularios y conservar la sesión
- Estado: En revisión · Prioridad: P0 · Esfuerzo: M · Ejecuta: 🧠 modelo de frontera (nube)
- Iteración: 1
- Rama: `claude/project-thread-rcvlcu` (asignada por la nube, en lugar de `fix/T-020-form-feedback-session`) · Depende de: T-010, T-031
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
- [x] `./scripts/verify.sh` pasa y la cobertura no baja. Evidencia: 2026-12-22, ya con el PR #22 incorporado, 158 tests del back y 41 del front en verde; el front sube de 34,85 % a 56,24 % y el back sigue en 92,39 %
- [x] En el navegador: login incorrecto muestra error, alta vacía no muestra éxito y recargar conserva la sesión (capturas 375 y 1280). Evidencia: Chromium con la API real en ambos anchos, sin errores de página; también registro repetido (409), registro que inicia sesión, token inválido (401) y alta completa (201, solo a 1280). Las capturas están en el hilo del proyecto

## Notas de implementación
- Sin el arreglo fallan 18 de los 20 casos iniciales, la mayoría con:
  ```
  Unable to find role="alert"
  ```
- El detalle que manda la API es técnico y está en inglés: cada formulario define su texto por código.
- «Cuenta» leía al usuario antes de tenerlo y se rompía al recargar; ahora muestra un aviso. Las rutas según el rol siguen en T-026.
- Pendiente: revisión independiente y merge, después de #22.

## Resultado
- PR: [PR #23](https://github.com/MatiasNicolasAcevedo/c15-33-ft-java-react/pull/23) · Qué cambió: los formularios muestran el motivo del error, registrarse inicia sesión y la sesión sobrevive a una recarga · Pendientes → rutas según el rol (T-026), campos sin etiqueta (T-027)
