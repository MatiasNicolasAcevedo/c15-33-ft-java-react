import { useEffect } from 'react'

/** El mismo <title> de index.html: se ve en la home y mientras la pantalla no sabe su título. */
export const DEFAULT_TITLE = 'Clonair · Alojamientos para tu próximo viaje'

/** Título de la pestaña: «Casa del lago · Clonair». Al salir de la pantalla vuelve el general. */
export const useTitle = (title) => {
  useEffect(() => {
    document.title = title ? `${title} · Clonair` : DEFAULT_TITLE
    return () => { document.title = DEFAULT_TITLE }
  }, [title])
}
