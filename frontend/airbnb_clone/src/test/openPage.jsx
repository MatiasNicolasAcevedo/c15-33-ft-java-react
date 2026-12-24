import { transferableAbortController } from 'node:util'
import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { createAppRouter, Router } from '../routes/Routes'

// El router navega con un Request de Node, que desde Node 24 rechaza el AbortSignal de jsdom: se usan los de Node.
const nodeController = transferableAbortController()

export const stubNodeAbort = () => {
  vi.stubGlobal('AbortController', nodeController.constructor)
  vi.stubGlobal('AbortSignal', nodeController.signal.constructor)
}
stubNodeAbort()

let router

/** Abre una URL como al escribirla o recargarla: con un router nuevo, que descarga el código de esa pantalla. */
export const openPage = (path) => {
  window.history.pushState(null, '', path)
  router?.dispose()
  router = createAppRouter()
  return render(<Router router={router} />)
}
