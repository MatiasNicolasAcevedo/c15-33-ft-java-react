import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { seriousViolations } from '../../../test/axe'
import { OnDemandDialog } from './OnDemandDialog'

const Dialog = ({ open, text }) => (open ? <div role="dialog">{text}</div> : <p>Montado y cerrado</p>)

const Page = ({ load }) => {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Abrir</button>
      <button onClick={close}>Listo</button>
      <OnDemandDialog load={load} open={open} onCancel={close} text="Contenido" />
    </>
  )
}

const renderPage = (load) => {
  render(<Page load={load} />)
  return userEvent.setup()
}
const open = () => screen.getByRole('button', { name: 'Abrir' })

describe('diálogo que se descarga al abrirlo', () => {
  it('lo descarga una sola vez, recién al abrirlo, y queda montado al cerrarlo', async () => {
    const load = vi.fn(async () => Dialog)
    const user = renderPage(load)
    expect(load).not.toHaveBeenCalled()

    await user.click(open())
    expect(await screen.findByRole('dialog')).toHaveTextContent('Contenido')
    await user.click(screen.getByRole('button', { name: 'Listo' }))
    expect(screen.getByText('Montado y cerrado')).toBeInTheDocument()
    await user.click(open())

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('mientras llega avisa, y tocar el botón otra vez no lo cancela', async () => {
    let arrive
    const load = vi.fn(() => new Promise((resolve) => { arrive = () => resolve(Dialog) }))
    const user = renderPage(load)

    await user.click(open())
    await user.click(open())
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…')
    arrive()

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('no se abre si, mientras llegaba, la persona pasó a otra cosa', async () => {
    let arrive
    const user = renderPage(() => new Promise((resolve) => { arrive = () => resolve(Dialog) }))

    await user.click(open())
    screen.getByRole('button', { name: 'Listo' }).focus()
    arrive()

    expect(await screen.findByText('Montado y cerrado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Listo' })).toHaveFocus()
    await user.click(open())
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('si no llega lo avisa, y el mismo botón lo descarga otra vez', async () => {
    const load = vi.fn(async () => Dialog).mockRejectedValueOnce(new TypeError('sin conexión'))
    const user = renderPage(load)

    await user.click(open())
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos abrir')
    expect(await seriousViolations()).toEqual([])
    await user.click(open())

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('el aviso se puede cerrar', async () => {
    const user = renderPage(vi.fn().mockRejectedValue(new TypeError('sin conexión')))
    await user.click(open())
    await screen.findByRole('alert')

    await user.click(screen.getByRole('button', { name: 'Cerrar' }))

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })
})
