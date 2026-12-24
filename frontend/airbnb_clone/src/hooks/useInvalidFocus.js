import { useEffect, useRef } from 'react'

/**
 * Con errores nuevos, pasa el foco al primer campo marcado con aria-invalid. Devuelve la ref del formulario.
 * `fieldErrors`: el motivo de cada campo, o {}. Tiene que ser otro objeto en cada intento.
 */
export const useInvalidFocus = (fieldErrors) => {
  const form = useRef(null)
  useEffect(() => {
    if (Object.keys(fieldErrors).length > 0) form.current?.querySelector('[aria-invalid="true"]')?.focus()
  }, [fieldErrors])

  return form
}
