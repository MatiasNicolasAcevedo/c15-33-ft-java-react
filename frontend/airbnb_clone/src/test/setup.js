import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './msw/server'

// Los diálogos tardan unos 500 ms en cerrarse por su animación, y más de 1 s (el límite por defecto) con la CPU ocupada.
configure({ asyncUtilTimeout: 5000 })

// jsdom no implementa la Web Animations API, que usan los botones de Material Tailwind al hacer clic.
Element.prototype.animate ??= () => ({ onfinish: null })

// jsdom tampoco tiene ResizeObserver, y su scrollTo solo avisa que no está implementado: los usa la posición de desplazamiento.
window.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.scrollTo = () => {}
// Ni scrollIntoView, que sigue a la foto que se mueve: se comprueba en owner-property.spec.ts.
Element.prototype.scrollIntoView ??= () => {}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  localStorage.clear()
  sessionStorage.clear()
})

afterAll(() => server.close())
