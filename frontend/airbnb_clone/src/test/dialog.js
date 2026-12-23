import { expect } from 'vitest'
import { screen, waitFor } from '@testing-library/react'

/**
 * Espera al diálogo y a que tome el foco, que llega un cuadro después de abrirse.
 * Sin esto, un test que confirma enseguida le gana: el diálogo toma el foco tarde y se lo saca al aviso del resultado.
 */
export const findFocusedDialog = async (name) => {
  const dialog = await screen.findByRole('dialog', { name })
  await waitFor(() => expect(dialog).toContainElement(document.activeElement))
  return dialog
}
