/**
 * Error de una llamada a la API. `status` es el código HTTP, o 0 si no hubo respuesta;
 * `errors`, el motivo de cada campo que rechazó un 400: { firstname: "es obligatorio" }.
 */
export class ApiError extends Error {
  constructor(status, errors = {}) {
    super(`La API respondió ${status || 'con un error de red'}`)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

const NETWORK_ERROR = 'No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.'
const UNEXPECTED_ERROR = 'Algo salió mal de nuestro lado. Intentá de nuevo en unos minutos.'

/**
 * Texto para mostrar al usuario. `messages` da el motivo de cada código según el formulario:
 * el detalle que manda la API es técnico y no se muestra.
 */
export const getErrorMessage = (error, messages = {}) => {
  if (error instanceof ApiError && error.status === 0) return NETWORK_ERROR
  return messages[error?.status] ?? UNEXPECTED_ERROR
}
