import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../context/authContext'
import { API_URL } from '../../services/config'
import { server } from '../../test/msw/server'
import { ana, problem, profileHandler, tokenFor } from '../../test/session'
import { NavBar } from '../navbar/NavBar'
import { PropertyRegister } from './PropertyRegister'

const submitForm = async (respond) => {
  const token = tokenFor(ana.username)
  localStorage.setItem('token', token)
  server.use(profileHandler(ana, token), http.post(`${API_URL}/property`, respond))
  render(<MemoryRouter><AuthProvider><NavBar hideSearch /><PropertyRegister /></AuthProvider></MemoryRouter>)
  await userEvent.setup().click(screen.getByRole('button', { name: 'Enviar Formulario' }))
}

describe('alta de propiedad', () => {
  it('muestra qué falta y no informa éxito cuando la API responde 400', async () => {
    await submitForm(() => problem(400))

    expect(await screen.findByRole('alert')).toHaveTextContent('Falta completar algún dato')
    expect(screen.queryByText('¡Propiedad Registrada!')).not.toBeInTheDocument()
  })

  it('avisa que la sesión venció y la cierra cuando la API responde 401', async () => {
    await submitForm(() => problem(401))

    expect(await screen.findByRole('alert')).toHaveTextContent('Tu sesión venció')
    expect(screen.getByRole('button', { name: 'Iniciar Sesión' })).toBeInTheDocument()
    expect(localStorage.getItem('token')).toBeNull()
  })

  it('explica que hace falta una cuenta de propietario cuando la API responde 403', async () => {
    await submitForm(() => problem(403))

    expect(await screen.findByRole('alert')).toHaveTextContent('cuenta de propietario')
  })

  it('avisa que no hay conexión cuando falla la red', async () => {
    await submitForm(() => HttpResponse.error())

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos con el servidor')
    expect(screen.queryByText('¡Propiedad Registrada!')).not.toBeInTheDocument()
  })

  it('informa éxito cuando la API creó la propiedad', async () => {
    await submitForm(() => new HttpResponse(null, { status: 201 }))

    expect(await screen.findByText('¡Propiedad Registrada!')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('avisa los límites de la API antes de enviar', () => {
    render(<MemoryRouter><AuthProvider><PropertyRegister /></AuthProvider></MemoryRouter>)

    expect(screen.getByText(/de 1 a 10 fotos .* hasta 10 MB cada una/)).toBeInTheDocument()
    expect(document.querySelector('textarea[name="description"]')).toHaveAttribute('maxlength', '255')
  })

  it('envía solo la última selección de fotos', async () => {
    // jsdom no implementa createObjectURL.
    URL.createObjectURL = vi.fn()
    // Se mira el pedido en fetch: MSW no puede leer el FormData de jsdom.
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 201 }))
    render(<MemoryRouter><AuthProvider><PropertyRegister /></AuthProvider></MemoryRouter>)
    const user = userEvent.setup()
    const input = document.querySelector('input[name="images"]')
    const photo = (name) => new File(['x'], name, { type: 'image/jpeg' })

    await user.upload(input, [photo('a.jpg'), photo('b.jpg')])
    await user.upload(input, [photo('c.jpg')])
    await user.click(screen.getByRole('button', { name: 'Enviar Formulario' }))

    await screen.findByText('¡Propiedad Registrada!')
    const sent = fetch.mock.calls.at(-1)[1].body.getAll('images')
    expect(sent.map((file) => file.name)).toEqual(['c.jpg'])
  })
})
