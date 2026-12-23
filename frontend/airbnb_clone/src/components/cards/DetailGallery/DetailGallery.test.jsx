import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { DetailGallery } from './DetailGallery'
import { API_URL } from '../../../services/config'
import { seriousViolations } from '../../../test/axe'

const renderGallery = (...imageIds) => render(<DetailGallery title="Casa de prueba" imageIds={imageIds} />)

const isCounter = (_text, element) => element.matches('[aria-live]')

const expectPhoto = (id, position) => {
  expect(screen.getByRole('img', { name: 'Foto de Casa de prueba' })).toHaveAttribute('src', `${API_URL}/img/${id}`)
  expect(screen.getByText(isCounter)).toHaveTextContent(`Foto ${position}`)
}

describe('DetailGallery', () => {
  it('con varias fotos empieza por la portada y da la vuelta con las flechas', async () => {
    const user = userEvent.setup()
    renderGallery('a', 'b', 'c')
    expectPhoto('a', '1 de 3')

    await user.click(screen.getByRole('button', { name: 'Foto siguiente' }))
    expectPhoto('b', '2 de 3')

    await user.click(screen.getByRole('button', { name: 'Foto anterior' }))
    await user.click(screen.getByRole('button', { name: 'Foto anterior' }))
    expectPhoto('c', '3 de 3')
  })

  it('una miniatura muestra su foto y queda marcada', async () => {
    renderGallery('a', 'b', 'c')

    await userEvent.setup().click(screen.getByRole('button', { name: 'Ver foto 3' }))

    expectPhoto('c', '3 de 3')
    expect(screen.getByRole('button', { name: 'Ver foto 3' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'Ver foto 1' })).toHaveAttribute('aria-current', 'false')
  })

  it('se recorre solo con el teclado y sin perder el foco', async () => {
    const user = userEvent.setup()
    renderGallery('a', 'b', 'c')

    await user.tab()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    expectPhoto('c', '3 de 3')
    await user.keyboard('{ArrowLeft}')
    expectPhoto('b', '2 de 3')
    expect(screen.getByRole('button', { name: 'Foto anterior' })).toHaveFocus()

    await user.keyboard('{Enter}')
    expectPhoto('a', '1 de 3')
  })

  it('deja al navegador Alt + flecha, que es volver atrás', () => {
    renderGallery('a', 'b')

    const notPrevented = fireEvent.keyDown(screen.getByRole('button', { name: 'Foto siguiente' }), { key: 'ArrowLeft', altKey: true })

    expect(notPrevented).toBe(true)
    expectPhoto('a', '1 de 2')
  })

  it.each([
    ['a la izquierda pasa a la siguiente', [200, 100], [100, 110], 'b', '2 de 3'],
    ['a la derecha vuelve a la anterior', [100, 100], [200, 110], 'c', '3 de 3'],
    ['hacia abajo solo desplaza la página', [200, 100], [140, 300], 'a', '1 de 3'],
    ['mínimo no cuenta', [200, 100], [180, 100], 'a', '1 de 3'],
  ])('un gesto %s', (_name, [x1, y1], [x2, y2], id, position) => {
    renderGallery('a', 'b', 'c')
    const gallery = screen.getByRole('group', { name: 'Fotos del alojamiento' })

    fireEvent.touchStart(gallery, { touches: [{ clientX: x1, clientY: y1 }] })
    fireEvent.touchEnd(gallery, { changedTouches: [{ clientX: x2, clientY: y2 }] })

    expectPhoto(id, position)
  })

  it('con la página ampliada, el gesto la mueve y no cambia de foto', () => {
    vi.stubGlobal('visualViewport', { scale: 2 })
    onTestFinished(() => { vi.unstubAllGlobals() })
    renderGallery('a', 'b')
    const gallery = screen.getByRole('group', { name: 'Fotos del alojamiento' })

    fireEvent.touchStart(gallery, { touches: [{ clientX: 200, clientY: 100 }] })
    fireEvent.touchEnd(gallery, { changedTouches: [{ clientX: 100, clientY: 100 }] })

    expectPhoto('a', '1 de 2')
  })

  it('con una sola foto la muestra sin controles', () => {
    renderGallery('a')

    expect(screen.getByRole('img', { name: 'Foto de Casa de prueba' })).toHaveAttribute('src', `${API_URL}/img/a`)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByText(isCounter)).not.toBeInTheDocument()
  })

  it('sin fotos no pide ninguna imagen', () => {
    renderGallery()

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it.each([[[]], [['a']], [['a', 'b', 'c']]])('no tiene fallas graves de axe con %j', async (imageIds) => {
    renderGallery(...imageIds)

    expect(await seriousViolations()).toEqual([])
  })
})
