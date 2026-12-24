import { render, screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PropertyPhoto } from './PropertyPhoto'
import { API_URL } from '../../../services/config'
import { server } from '../../../test/msw/server'
import { privatePhotoHandler } from '../../../test/photos'
import { problem } from '../../../test/session'

const photo = () => screen.getByRole('img', { name: 'Foto' })

describe('PropertyPhoto', () => {
  beforeEach(() => localStorage.setItem('token', 'mi-token'))

  it('si la propiedad está activa usa la dirección pública, sin pedirla con el token', () => {
    render(<PropertyPhoto id="a" alt="Foto" />)

    expect(photo()).toHaveAttribute('src', `${API_URL}/img/a`)
  })

  it('si está inactiva la pide con el token y libera la memoria al cambiarla o salir', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    server.use(privatePhotoHandler('mi-token'))
    const { rerender, unmount } = render(<PropertyPhoto id="a" active={false} alt="Foto" />)
    expect(photo()).not.toHaveAttribute('src')

    await waitFor(() => expect(photo()).toHaveAttribute('src', expect.stringMatching(/^blob:/)))
    const first = photo().getAttribute('src')

    rerender(<PropertyPhoto id="b" active={false} alt="Foto" />)
    expect(revoke).toHaveBeenCalledWith(first)
    await waitFor(() => expect(photo()).toHaveAttribute('src', expect.stringMatching(/^blob:/)))
    const second = photo().getAttribute('src')
    expect(second).not.toBe(first)

    unmount()
    expect(revoke).toHaveBeenCalledWith(second)
  })

  it('si la API la rechaza queda el texto alternativo', async () => {
    const answer = vi.fn(() => problem(404))
    server.use(http.get(`${API_URL}/img/:id`, answer))
    render(<PropertyPhoto id="a" active={false} alt="Foto" />)

    await waitFor(() => expect(answer).toHaveBeenCalled())
    expect(photo()).not.toHaveAttribute('src')
  })
})
