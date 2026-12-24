import { http, HttpResponse } from 'msw'
import { API_URL } from '../services/config'

export const ana = {
  id: 'user-test-1',
  username: 'ana.ñandú@example.test',
  firstname: 'Ana',
  lastname: 'Prueba',
  country: 'Argentina',
  role: 'OWNER',
  propertyIds: [],
  contact: null,
  description: null,
}

/** JWT con la forma del que emite la API (base64url, UTF-8). La firma no se valida en el front. */
export const tokenFor = (username, signature = 'firma') => {
  const encode = (value) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encode({ alg: 'HS256' })}.${encode({ sub: username })}.${signature}`
}

export const problem = (status, errors) => HttpResponse.json(
  { type: 'about:blank', status, detail: 'Detalle interno en inglés', ...(errors && { errors }) },
  { status, headers: { 'Content-Type': 'application/problem+json' } },
)

/** GET /user/username/{username}: responde el perfil solo con el token esperado; si no, 401. */
export const profileHandler = (user, token) => http.get(`${API_URL}/user/username/:username`, ({ params, request }) =>
  params.username === user.username && request.headers.get('Authorization') === `Bearer ${token}`
    ? HttpResponse.json(user)
    : problem(401))
