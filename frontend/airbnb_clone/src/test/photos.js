import { http, HttpResponse } from 'msw'
import { API_URL } from '../services/config'
import { problem } from './session'

/** GET /img/{id} de una propiedad inactiva: responde la foto solo con el token esperado; si no, 404. */
export const privatePhotoHandler = (token) => http.get(`${API_URL}/img/:id`, ({ request }) =>
  request.headers.get('Authorization') === `Bearer ${token}`
    ? new HttpResponse(new Uint8Array([0xFF, 0xD8, 0xFF]), { headers: { 'Content-Type': 'image/jpeg' } })
    : problem(404))
