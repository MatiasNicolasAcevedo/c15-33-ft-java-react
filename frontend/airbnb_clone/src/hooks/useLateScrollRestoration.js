import { useEffect } from 'react'

const USER_INPUT = ['wheel', 'touchstart', 'pointerdown', 'mousedown', 'keydown']

/**
 * Completa a `ScrollRestoration`, que al volver atrás recupera la posición antes de que responda la API,
 * cuando la página todavía es corta: la repite cada vez que la página crece, hasta que la persona la usa.
 */
export const useLateScrollRestoration = (router) => {
  useEffect(() => {
    let location
    let stop = () => {}

    const follow = (state) => {
      // Al abrir una dirección, la posición se sabe recién cuando llegó el código de la pantalla.
      if (!state.initialized || state.location === location) return
      location = state.location
      stop()
      const position = state.restoreScrollPosition
      if (!position) return

      const observer = new ResizeObserver(() => window.scrollTo(0, position))
      stop = () => {
        observer.disconnect()
        USER_INPUT.forEach((type) => window.removeEventListener(type, stop, true))
      }
      USER_INPUT.forEach((type) => window.addEventListener(type, stop, true))
      observer.observe(document.body)
    }

    follow(router.state)
    const unsubscribe = router.subscribe(follow)
    return () => {
      unsubscribe()
      stop()
    }
  }, [router])
}
