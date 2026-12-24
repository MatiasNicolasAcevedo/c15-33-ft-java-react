/**
 * API simulada de la demo online: responde en el navegador lo mismo que el back, sin enviar nada.
 * Copia las reglas que se notan al usar la app (permisos, validaciones, fechas ocupadas); no es seguridad.
 * Solo entra en el build de demo (`npm run build:demo`). Contrato: docs/ARCHITECTURE.md y docs/specs/reservations.md.
 */
import { categories, services, subcategories } from '../components/property/propertyOptions'
import { addDays, countNights } from '../components/reservation/reservationDates'
import { API_URL } from '../services/config'
import { isPhoto, toStoredPhoto } from './photos'
import { DEMO_PASSWORD, demoProperties, demoUsers } from './seed'

const STORAGE_KEY = 'clonair-demo'
// Subila al cambiar la forma de los datos o los de seed.js: quien vuelve empieza con los nuevos.
const STATE_VERSION = 1
const REQUIRED = 'es obligatorio'
const PHOTO_LIMITS = 'admite de 1 a 10 fotos de hasta 10 MB cada una'

/** Respuesta de error: se lanza desde cualquier regla. */
class Problem extends Error {
  constructor(status, errors) {
    super(`HTTP ${status}`)
    this.status = status
    this.errors = errors
  }
}

const reject = (status, errors) => { throw new Problem(status, errors) }

/** «Hoy» en UTC−12, como la API. */
const today = () => new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString().slice(0, 10)

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, '0')).join('')

// ---------- Datos

const initialState = () => {
  const lakeHouse = demoProperties.find(({ id }) => id === 'casa-del-lago')
  return {
    users: demoUsers,
    properties: demoProperties,
    reservations: [{
      id: 'viaje-demo',
      guestId: 'demo-guest',
      propertyId: lakeHouse.id,
      checkIn: addDays(today(), 30),
      checkOut: addDays(today(), 34),
      guests: 2,
      nightlyPrice: lakeHouse.value,
      status: 'CONFIRMED',
    }],
  }
}

const readState = () => {
  try {
    const { version, ...state } = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return version === STATE_VERSION ? state : initialState()
  } catch { // No hay nada guardado, o no se puede leer.
    return initialState()
  }
}

const saveState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STATE_VERSION, ...state }))
  } catch {
    reject(413) // El navegador limita cuánto se guarda: solo pasa con muchas fotos.
  }
}

/** Vuelve a los datos del principio y cierra la sesión. */
export const resetDemo = () => {
  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem('token')
}

// ---------- Sesión

/** Token con la forma de un JWT, porque la app lee de ahí el mail. No está firmado. */
const tokenFor = ({ username }) => {
  const encode = (value) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `${encode({ alg: 'none' })}.${encode({ sub: username })}.demo`
}

/** Usuario del pedido, o undefined sin token. Como en la API, un token que no sirve da 401 también en lo público. */
const currentUser = (state, headers) => {
  const token = headers.get('Authorization')?.replace(/^Bearer /, '')
  if (token === undefined || token === '') return undefined
  return state.users.find((user) => tokenFor(user) === token) ?? reject(401)
}

// ---------- Validaciones

const text = (value, max, required = true) => {
  if (!value?.trim()) return required ? REQUIRED : undefined
  return value.length > max ? `admite hasta ${max} caracteres` : undefined
}

const positive = (value, max = Infinity) => {
  if (value === null || value === undefined || value === '') return REQUIRED
  if (!(Number(value) > 0)) return 'debe ser mayor a 0'
  return Number(value) > max ? `admite hasta ${max}` : undefined
}

const oneOf = (options, value) => {
  if (value === null) return REQUIRED
  return options.some((option) => option.value === value.toLowerCase()) ? undefined : 'no es una opción válida'
}

/** Lanza 400 con el motivo de cada campo, si hay alguno. */
const check = (rules) => {
  const errors = Object.fromEntries(Object.entries(rules).filter(([, reason]) => reason))
  if (Object.keys(errors).length > 0) reject(400, errors)
}

// ---------- Respuestas

const isVisible = (property, user) => property.active || user?.role === 'ADMIN' || user?.id === property.ownerId

const toProperty = (state, { ownerId, ...property }) => ({
  ...property,
  hostName: state.users.find(({ id }) => id === ownerId)?.firstname || 'Anfitrión',
})

const toUser = (state, user) => ({
  ...user,
  propertyIds: state.properties.filter(({ ownerId }) => ownerId === user.id).map(({ id }) => id),
})

const toReservation = (state, reservation) => {
  const { id, propertyId, checkIn, checkOut, guests, nightlyPrice, status } = reservation
  const property = state.properties.find((other) => other.id === propertyId)
  const nights = countNights(reservation)
  return {
    id,
    propertyId,
    checkIn,
    checkOut,
    guests,
    nightlyPrice,
    status,
    propertyTitle: property.title,
    propertyActive: property.active,
    city: property.location.city,
    country: property.location.country,
    imageId: property.imageIds[0] ?? null,
    nights,
    total: Math.round(nightlyPrice * nights * 100) / 100,
    cancellable: status === 'CONFIRMED' && checkIn > today(),
  }
}

// ---------- Reglas

const requireRole = (user, ...roles) => {
  if (!user) reject(401)
  if (!roles.includes(user.role)) reject(403)
  return user
}

const findProperty = (state, id, allowed = () => true) =>
  state.properties.find((property) => property.id === id && allowed(property)) ?? reject(404)

const readProperty = async (form, isNew) => {
  const field = (name) => form.get(name)
  const files = form.getAll('images').filter((file) => file.size > 0)
  const chosenServices = (field('services') || '').split(',').filter(Boolean)
  check({
    title: text(field('title'), 100),
    description: text(field('description'), 255),
    category: oneOf(categories, field('category')),
    subCategory: oneOf(subcategories, field('subCategory')),
    value: positive(field('value'), 1000000),
    country: text(field('country'), 255),
    city: text(field('city'), 255),
    bathroom: positive(field('bathroom')),
    bed: positive(field('bed')),
    bedroom: positive(field('bedroom')),
    services: chosenServices.map((service) => oneOf(services, service)).find(Boolean),
    images: (isNew && files.length === 0 && REQUIRED) || (files.length > 10 || files.some(({ size }) => size > 10 * 1024 * 1024))
      && PHOTO_LIMITS,
  })
  let photos
  try {
    photos = await Promise.all(files.map(async (file) => {
      if (!(await isPhoto(file))) reject(400)
      // Lo que sigue a # no es parte de la imagen: distingue dos fotos idénticas.
      return `${await toStoredPhoto(file)}#${newId()}`
    }))
  } catch {
    reject(400, { images: 'solo admite fotos JPEG, PNG o WebP' })
  }
  return {
    title: field('title'),
    description: field('description'),
    category: field('category').toUpperCase(),
    subCategory: field('subCategory').toUpperCase(),
    value: Number(field('value')),
    active: field('active') === 'true',
    location: { country: field('country'), city: field('city') },
    bathroom: Number(field('bathroom')),
    bed: Number(field('bed')),
    bedroom: Number(field('bedroom')),
    services: chosenServices.map((service) => service.toUpperCase()),
    ...(photos.length > 0 && { imageIds: photos }),
  }
}

/** Fotos que quedan al editar: las de `keptImageIds`, en ese orden, y las nuevas en sus lugares o al final. Sin ese campo, las nuevas reemplazan. */
const mergePhotos = (current, form, added = []) => {
  if (!form.has('keptImageIds')) return added.length > 0 ? added : current
  const kept = [...new Set(form.getAll('keptImageIds').filter(Boolean))]
  if (!kept.every((id) => current.includes(id))) {
    reject(400, { images: 'alguna de las fotos que querés conservar ya no está' })
  }
  const total = kept.length + added.length
  check({ images: (total === 0 || total > 10) && PHOTO_LIMITS })
  if (!form.has('newImagePositions')) return [...kept, ...added]
  const positions = form.getAll('newImagePositions').map(Number)
  const places = Array.from({ length: total }, (_, place) => place)
  check({
    newImagePositions: (new Set(positions).size !== added.length || positions.length !== added.length
      || !positions.every((position) => places.includes(position))) && 'debe dar un lugar distinto a cada foto nueva',
  })
  const rest = [...kept]
  return places.map((place) => (positions.includes(place) ? added[positions.indexOf(place)] : rest.shift()))
}

const withoutProperties = (state, isDeleted) => {
  const properties = state.properties.filter((property) => !isDeleted(property))
  const kept = new Set(properties.map(({ id }) => id))
  return { ...state, properties, reservations: state.reservations.filter(({ propertyId }) => kept.has(propertyId)) }
}

const replace = (list, item) => list.map((other) => (other.id === item.id ? item : other))

/** Cada ruta recibe { state, user, id, body } y devuelve [código, cuerpo, estado nuevo]. */
const routes = [
  ['POST', '/auth/login', ({ state, body }) => {
    check({ username: body.username ? undefined : REQUIRED, password: body.password ? undefined : REQUIRED })
    const user = state.users.find(({ username }) => username.toLowerCase() === body.username.toLowerCase()) ?? reject(401)
    // De una cuenta creada en la demo no se guarda la contraseña, así que se acepta cualquiera.
    if (demoUsers.some(({ id }) => id === user.id) && body.password !== DEMO_PASSWORD) reject(401)
    return [200, { token: tokenFor(user), role: [user.role] }]
  }],

  ['POST', '/auth/register', ({ state, body }) => {
    check({
      username: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.username) ? undefined : 'debe ser un mail válido de hasta 255 caracteres',
      password: /^(?=.*[A-Z])(?=.*\d).{8,72}$/.test(body.password) ? undefined : 'debe tener al menos 8 caracteres, una mayúscula y un número, y ocupar hasta 72 bytes',
      firstname: text(body.firstname, 255),
      lastname: text(body.lastname, 255),
      country: text(body.country, 255),
      contact: text(body.contact, 30, false),
      role: ['USER', 'OWNER'].includes(body.role) ? undefined : 'debe ser USER u OWNER',
    })
    const { username, firstname, lastname, country, role, contact } = body
    if (state.users.some((user) => user.username.toLowerCase() === username.toLowerCase())) reject(409)
    const user = { id: newId(), username, firstname, lastname, country, role, contact: contact?.trim() ? contact : null, description: null }
    return [201, { token: tokenFor(user), role: null }, { ...state, users: [...state.users, user] }]
  }],

  ['GET', '/user', ({ state, user }) => {
    requireRole(user, 'ADMIN')
    return [200, state.users.map((other) => toUser(state, other))]
  }],

  ['GET', '/user/username/:id', ({ state, user, id }) => {
    requireRole(user, 'USER', 'OWNER', 'ADMIN')
    const requested = state.users.find(({ username }) => username === id) ?? reject(404)
    if (user.role !== 'ADMIN' && user.id !== requested.id) reject(403)
    return [200, toUser(state, requested)]
  }],

  ['PUT', '/user/:id', ({ state, user, id, body }) => {
    requireRole(user, 'USER', 'OWNER', 'ADMIN')
    check({
      firstname: text(body.firstname, 255),
      lastname: text(body.lastname, 255),
      country: text(body.country, 255),
      contact: text(body.contact, 30, false),
      description: text(body.description, 1000, false),
    })
    if (user.id !== id) reject(403)
    const { firstname, lastname, country, contact = null, description = null } = body
    const updated = { ...user, firstname, lastname, country, contact, description }
    return [200, toUser(state, updated), { ...state, users: replace(state.users, updated) }]
  }],

  ['DELETE', '/user/:id', ({ state, user, id }) => {
    requireRole(user, 'ADMIN')
    if (!state.users.some((other) => other.id === id)) reject(404)
    const next = withoutProperties(state, ({ ownerId }) => ownerId === id)
    return [204, null, {
      ...next,
      users: state.users.filter((other) => other.id !== id),
      reservations: next.reservations.filter(({ guestId }) => guestId !== id),
    }]
  }],

  ['GET', '/property', ({ state, user }) => [
    200, state.properties.filter((property) => isVisible(property, user)).map((property) => toProperty(state, property)),
  ]],

  ['GET', '/property/user/:id', ({ state, user, id }) => [
    200, state.properties.filter((property) => property.ownerId === id && isVisible(property, user))
      .map((property) => toProperty(state, property)),
  ]],

  ['GET', '/property/:id/reserved-dates', ({ state, user, id }) => {
    findProperty(state, id, (property) => isVisible(property, user))
    return [200, state.reservations
      .filter((stay) => stay.propertyId === id && stay.status === 'CONFIRMED' && stay.checkOut > today())
      .map(({ checkIn, checkOut }) => ({ checkIn, checkOut }))
      .sort((one, other) => one.checkIn.localeCompare(other.checkIn))]
  }],

  ['GET', '/property/:id', ({ state, user, id }) => [
    200, toProperty(state, findProperty(state, id, (property) => isVisible(property, user))),
  ]],

  ['POST', '/property', async ({ state, user, body }) => {
    if (!user) reject(401)
    const property = await readProperty(body, true)
    requireRole(user, 'OWNER')
    const id = newId()
    const created = { ...property, id, ownerId: user.id, location: { id: `lugar-${id}`, ...property.location } }
    return [201, toProperty(state, created), { ...state, properties: [...state.properties, created] }]
  }],

  ['PUT', '/property/:id', async ({ state, user, id, body }) => {
    if (!user) reject(401)
    const changes = await readProperty(body, false)
    requireRole(user, 'OWNER')
    const property = findProperty(state, id)
    if (property.ownerId !== user.id) reject(403)
    const imageIds = mergePhotos(property.imageIds, body, changes.imageIds)
    const updated = { ...property, ...changes, imageIds, location: { ...property.location, ...changes.location } }
    return [200, null, { ...state, properties: replace(state.properties, updated) }]
  }],

  ['DELETE', '/property/:id', ({ state, user, id }) => {
    requireRole(user, 'OWNER', 'ADMIN')
    if (findProperty(state, id).ownerId !== user.id && user.role !== 'ADMIN') reject(403)
    return [204, null, withoutProperties(state, (property) => property.id === id)]
  }],

  ['GET', '/reservation/mine', ({ state, user }) => {
    requireRole(user, 'USER', 'OWNER')
    return [200, state.reservations.filter(({ guestId }) => guestId === user.id)
      .sort((one, other) => one.checkIn.localeCompare(other.checkIn))
      .map((reservation) => toReservation(state, reservation))]
  }],

  ['POST', '/reservation', ({ state, user, body }) => {
    if (!user) reject(401)
    const { propertyId, checkIn, checkOut, guests } = body
    check({
      propertyId: propertyId ? undefined : REQUIRED,
      checkIn: checkIn ? undefined : REQUIRED,
      checkOut: checkOut ? undefined : REQUIRED,
      guests: positive(guests),
    })
    requireRole(user, 'USER', 'OWNER')
    const nights = countNights({ checkIn, checkOut })
    check({
      checkIn: (checkIn < today() && 'no puede ser una fecha pasada')
        || (checkIn > addDays(today(), 365) && 'admite hasta 365 días de anticipación'),
      checkOut: (nights < 1 && 'debe ser posterior a la llegada') || (nights > 30 && 'admite hasta 30 noches'),
    })
    const property = findProperty(state, propertyId, ({ active }) => active)
    if (property.ownerId === user.id) reject(403)
    check({ guests: guests > property.bed && `admite hasta ${property.bed}` })
    if (state.reservations.some((stay) => stay.propertyId === propertyId && stay.status === 'CONFIRMED'
      && stay.checkIn < checkOut && stay.checkOut > checkIn)) reject(409)
    const reservation = {
      id: newId(), guestId: user.id, propertyId, checkIn, checkOut, guests, nightlyPrice: property.value, status: 'CONFIRMED',
    }
    return [201, toReservation(state, reservation), { ...state, reservations: [...state.reservations, reservation] }]
  }],

  ['DELETE', '/reservation/:id', ({ state, user, id }) => {
    requireRole(user, 'USER', 'OWNER')
    const reservation = state.reservations.find((stay) => stay.id === id) ?? reject(404)
    if (reservation.guestId !== user.id) reject(403)
    if (reservation.status === 'CANCELLED') return [204, null]
    if (reservation.checkIn <= today()) reject(409)
    return [204, null, { ...state, reservations: replace(state.reservations, { ...reservation, status: 'CANCELLED' }) }]
  }],
].map(([method, path, handler]) => [method, new RegExp(`^${path.replace(':id', '([^/]+)')}$`), handler])

const respond = async (path, { method = 'GET', headers, body } = {}) => {
  try {
    const state = readState()
    const user = currentUser(state, new Headers(headers))
    for (const [routeMethod, pattern, handler] of routes) {
      const match = method === routeMethod && pattern.exec(path)
      if (match) {
        const [status, data, nextState] = await handler({
          state, user, id: match[1] && decodeURIComponent(match[1]), body: typeof body === 'string' ? JSON.parse(body) : body,
        })
        if (nextState) saveState(nextState)
        return data === null ? new Response(null, { status }) : Response.json(data, { status })
      }
    }
    return reject(404)
  } catch (error) {
    if (!(error instanceof Problem)) throw error
    const { status, errors } = error
    return Response.json({ type: 'about:blank', status, ...(errors && { errors }) },
      { status, headers: { 'Content-Type': 'application/problem+json' } })
  }
}

/** Desde acá, los pedidos a la API se responden en el navegador. Los demás siguen su camino. */
export const installDemoApi = () => {
  const realFetch = window.fetch
  window.fetch = (input, options) => (typeof input === 'string' && input.startsWith(API_URL)
    ? respond(input.slice(API_URL.length), options)
    : realFetch.call(window, input, options))
  return () => { window.fetch = realFetch }
}
