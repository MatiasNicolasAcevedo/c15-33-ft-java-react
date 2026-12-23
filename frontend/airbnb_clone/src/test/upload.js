/**
 * Elige archivos en un campo obligatorio. user-event no carga los archivos dentro de jsdom, que por eso lo sigue
 * viendo vacío y frena el envío: acá se le saca `required`. En un navegador lo prueba `owner-property.spec.ts`.
 */
export const uploadRequired = async (user, input, files) => {
  await user.upload(input, files)
  input.required = false
}
