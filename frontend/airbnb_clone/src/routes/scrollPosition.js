export const SCROLL_POSITIONS = 'clonair-scroll-positions'

/** Cada página abierta por su dirección llega con la clave «default»: sin la ruta, heredaría la posición de la anterior. */
export const scrollKey = ({ key, pathname, search }) => (key === 'default' ? pathname + search : key)

/**
 * Las posiciones guardadas sirven para recargar o volver: quien escribe otra vez una dirección ya visitada empieza arriba.
 * Hay que llamarla al abrir la página, antes de que `ScrollRestoration` las lea.
 */
export const forgetTypedPosition = () => {
  const [visit] = performance.getEntriesByType('navigation')
  const saved = sessionStorage.getItem(SCROLL_POSITIONS)
  if (visit?.type !== 'navigate' || !saved) return
  const { pathname, search } = window.location
  const positions = JSON.parse(saved)
  // Las claves no llevan la ruta base de la demo.
  delete positions[scrollKey({ key: 'default', pathname: pathname.replace(import.meta.env.BASE_URL, '/'), search })]
  sessionStorage.setItem(SCROLL_POSITIONS, JSON.stringify(positions))
}
