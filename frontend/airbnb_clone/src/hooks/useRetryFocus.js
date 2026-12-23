import { useCallback, useRef } from 'react'

/**
 * El botón «Reintentar» se desmonta al volver a cargar: antes, pasa el foco a la región que contiene
 * la pantalla para que no vuelva al principio de la página.
 * Usalo con <section ref={region} tabIndex={-1} aria-label="…">, que tiene que quedar montada.
 */
export const useRetryFocus = (reload) => {
  const region = useRef(null)
  const retry = useCallback(() => {
    region.current?.focus()
    reload()
  }, [reload])

  return [region, retry]
}
