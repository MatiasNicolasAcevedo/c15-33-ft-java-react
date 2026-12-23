import { transferableAbortController } from 'node:util'
import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { Router } from '../routes/Routes'

// El router navega con un Request de Node, que desde Node 24 rechaza el AbortSignal de jsdom: se usan los de Node.
const nodeController = transferableAbortController()

export const stubNodeAbort = () => {
  vi.stubGlobal('AbortController', nodeController.constructor)
  vi.stubGlobal('AbortSignal', nodeController.signal.constructor)
}
stubNodeAbort()

/** Abre una URL como al escribirla o recargarla: el router de la app escucha el historial. */
export const openPage = (path) => {
  window.history.pushState(null, '', path)
  window.dispatchEvent(new PopStateEvent('popstate'))
  return render(<Router />)
}
