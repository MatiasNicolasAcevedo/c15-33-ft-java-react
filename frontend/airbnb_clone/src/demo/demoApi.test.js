import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cancelReservation, createReservation, deleteProperty, deleteUser, getAllProperties, getMyReservations, getPropertiesByUserId,
  getProperty, getReservedDates, getSessionUser, login, logout, register, submitProperty, updateProfile, updateProperty,
} from '../services/apiRequests'
import { addDays, today } from '../components/reservation/reservationDates'
import { API_URL } from '../services/config'
import { installDemoApi, resetDemo } from './demoApi'
import { DEMO_PASSWORD } from './seed'

// jsdom no dibuja: achicar la foto se comprueba en el navegador (e2e/demo-tests).
vi.mock('./photos', async (importOriginal) => ({
  ...(await importOriginal()),
  toStoredPhoto: async (file) => `data:image/jpeg;base64,${file.name}`,
}))

const enter = (name) => login({ username: `demo-${name}@clonair.local`, password: DEMO_PASSWORD })
const stay = (from, to, more) => ({
  propertyId: 'loft-con-terraza', checkIn: addDays(today(), from), checkOut: addDays(today(), to), guests: 2, ...more,
})
/** Id de una foto subida: la imagen y, después de #, lo que la distingue de otra idéntica. */
const storedAs = (name) => expect.stringMatching(new RegExp(`^data:image/jpeg;base64,${name}#\\w+$`))
const png = (name) => ({ file: new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], name, { type: 'image/png' }) })
const listing = (more) => ({
  title: 'Casa nueva', description: 'Recién publicada', value: '99', active: 'true', country: 'Perú', city: 'Lima',
  category: 'house', subCategory: 'urban', bathroom: '1', bed: '2', bedroom: '1', serviceTypes: ['wifi', 'grill'],
  images: [png('frente.png'), png('fondo.png')], ...more,
})
const loft = { ...listing({ images: [] }), title: 'Loft renovado' }

describe('API simulada de la demo online', () => {
  let uninstall
  beforeEach(() => { uninstall = installDemoApi() })
  afterEach(() => uninstall())

  describe('sesión y perfil', () => {
    it('entra con las cuentas de demo y recupera su perfil', async () => {
      await enter('owner')

      expect(await getSessionUser()).toMatchObject({ role: 'OWNER', firstname: 'Demo', propertyIds: expect.arrayContaining(['casa-del-lago']) })
    })

    it('rechaza una contraseña incorrecta y una cuenta que no existe', async () => {
      await expect(login({ username: 'demo-owner@clonair.local', password: 'otra' })).rejects.toMatchObject({ status: 401 })
      await expect(login({ username: 'nadie@example.test', password: DEMO_PASSWORD })).rejects.toMatchObject({ status: 401 })
    })

    it('crea una cuenta sin guardar la contraseña, y no la duplica', async () => {
      const account = { username: 'ñandú@example.test', password: 'Secreta123', firstname: 'Eva', lastname: 'Paz', country: 'Chile', role: 'USER' }
      await register(account)

      expect(await getSessionUser()).toMatchObject({ username: account.username, firstname: 'Eva', role: 'USER' })
      expect(JSON.stringify({ ...localStorage })).not.toContain('Secreta123')
      await expect(register(account)).rejects.toMatchObject({ status: 409 })
      await expect(register({ ...account, username: 'x@example.test', role: 'ADMIN' })).rejects.toMatchObject({ status: 400 })
    })

    it('guarda el teléfono del registro y rechaza uno demasiado largo', async () => {
      const owner = { username: 'eva@example.test', password: 'Secreta123', firstname: 'Eva', lastname: 'Paz', country: 'Chile', role: 'OWNER' }
      await expect(register({ ...owner, contact: '1'.repeat(31) })).rejects.toMatchObject({ status: 400, errors: { contact: expect.any(String) } })
      await register({ ...owner, contact: '+56 9 1234 5678' })

      expect(await getSessionUser()).toMatchObject({ contact: '+56 9 1234 5678' })
    })

    it('edita solo el perfil propio y nombra los campos inválidos', async () => {
      await enter('guest')
      const profile = { firstname: 'Lu', lastname: 'Demo', country: 'Chile', contact: '', description: '' }

      expect(await updateProfile('demo-guest', profile)).toMatchObject({ firstname: 'Lu' })
      expect(await getSessionUser()).toMatchObject({ firstname: 'Lu' })
      await expect(updateProfile('demo-guest', { ...profile, lastname: ' ' })).rejects.toMatchObject({ status: 400, errors: { lastname: 'es obligatorio' } })
      await expect(updateProfile('demo-owner', profile)).rejects.toMatchObject({ status: 403 })
    })
  })

  describe('propiedades', () => {
    it('muestra el catálogo sin sesión y sin datos internos del dueño', async () => {
      const properties = await getAllProperties()

      expect(properties).toHaveLength(12)
      expect(properties[0]).toMatchObject({ title: 'Casa frente al mar', hostName: 'Demo' })
      expect(properties[0]).not.toHaveProperty('ownerId')
      await expect(getProperty('no-existe')).rejects.toMatchObject({ status: 404 })
    })

    it('publica con las fotos en orden, edita sin perderlas y borra', async () => {
      await enter('owner')
      const answer = await submitProperty(listing())
      const created = (await getAllProperties()).find(({ title }) => title === 'Casa nueva')

      expect(created).toMatchObject({
        category: 'HOUSE', value: 99, bed: 2, services: ['WIFI', 'GRILL'], location: { country: 'Perú', city: 'Lima' },
        imageIds: [storedAs('frente.png'), storedAs('fondo.png')],
      })

      expect(answer).toEqual(created)

      await updateProperty(created.id, listing({ title: 'Casa editada', images: [] }))
      expect(await getProperty(created.id)).toMatchObject({ title: 'Casa editada', imageIds: created.imageIds })

      await deleteProperty(created.id)
      await expect(getProperty(created.id)).rejects.toMatchObject({ status: 404 })
    })

    it('al editar deja las fotos elegidas en el orden pedido y agrega las nuevas al final', async () => {
      await enter('owner')
      const { id, imageIds: [front, back] } = await submitProperty(listing())
      const edit = (keptImageIds, ...images) => updateProperty(id, listing({ keptImageIds, images }))
      const stored = async () => (await getProperty(id)).imageIds

      await edit([back, front], png('nueva.png'))
      expect(await stored()).toEqual([back, front, storedAs('nueva.png')])
      await edit([back])
      expect(await stored()).toEqual([back])
      await edit([], png('otra.png'))
      expect(await stored()).toEqual([storedAs('otra.png')])

      const [current] = await stored()
      const tenMore = Array.from({ length: 10 }, (_, index) => png(`${index}.png`))
      for (const rejected of [edit([]), edit([current], ...tenMore), edit([current, 'ajena'])]) {
        await expect(rejected).rejects.toMatchObject({ status: 400, errors: { images: expect.any(String) } })
      }
      expect(await stored()).toEqual([current])
    })

    it('pone cada foto nueva en su lugar, y rechaza lugares repetidos, de más o fuera de rango', async () => {
      await enter('owner')
      const { id, imageIds: [front, back] } = await submitProperty(listing())
      const place = (...newImagePositions) => updateProperty(id, listing({
        keptImageIds: [back, front], images: [png('a.png'), png('b.png')], newImagePositions,
      }))

      for (const rejected of [place(0), place(1, 1), place(0, 4), place(0, 1, 2)]) {
        await expect(rejected).rejects.toMatchObject({ status: 400, errors: { newImagePositions: expect.any(String) } })
      }
      expect((await getProperty(id)).imageIds).toEqual([front, back])

      await place(2, 0)
      expect((await getProperty(id)).imageIds).toEqual([storedAs('b.png'), back, storedAs('a.png'), front])
    })

    it('dos fotos idénticas se quitan por separado', async () => {
      await enter('owner')
      const { id, imageIds } = await submitProperty(listing({ images: [png('igual.png'), png('igual.png')] }))
      expect(new Set(imageIds).size).toBe(2)

      await updateProperty(id, listing({ keptImageIds: [imageIds[1]], images: [] }))

      expect((await getProperty(id)).imageIds).toEqual([imageIds[1]])
    })

    it('rechaza un alta sin fotos, con un archivo que no es una foto o con datos inválidos', async () => {
      await enter('owner')
      const notPhoto = { file: new File(['hola'], 'nota.png', { type: 'image/png' }) }

      await expect(submitProperty(listing({ images: [] }))).rejects.toMatchObject({ status: 400, errors: { images: expect.any(String) } })
      await expect(submitProperty(listing({ images: [png('frente.png'), notPhoto] }))).rejects
        .toMatchObject({ status: 400, errors: { images: 'solo admite fotos JPEG, PNG o WebP' } })
      await expect(submitProperty(listing({ category: 'castillo' }))).rejects.toMatchObject({ errors: { category: 'no es una opción válida' } })
      await expect(submitProperty(listing({ value: '0', title: '' }))).rejects
        .toMatchObject({ errors: { value: 'debe ser mayor a 0', title: 'es obligatorio' } })
    })

    it('una propiedad inactiva solo la ven su dueño y el ADMIN', async () => {
      await enter('owner')
      await updateProperty('loft-con-terraza', { ...loft, active: 'false' })

      expect(await getProperty('loft-con-terraza')).toMatchObject({ active: false })
      expect(await getPropertiesByUserId('demo-owner')).toHaveLength(12)
      logout()
      await expect(getProperty('loft-con-terraza')).rejects.toMatchObject({ status: 404 })
      expect(await getAllProperties()).toHaveLength(11)
      await enter('admin')
      expect(await getProperty('loft-con-terraza')).toMatchObject({ active: false })
    })

    it('respeta los permisos', async () => {
      await expect(deleteProperty('casa-del-lago')).rejects.toMatchObject({ status: 401 })
      await enter('guest')
      await expect(submitProperty(listing())).rejects.toMatchObject({ status: 403 })
      await expect(deleteProperty('casa-del-lago')).rejects.toMatchObject({ status: 403 })
      await expect(deleteUser('demo-owner')).rejects.toMatchObject({ status: 403 })
    })
  })

  describe('reservas', () => {
    it('el huésped empieza con un viaje que puede cancelar, y las fechas quedan libres', async () => {
      await enter('guest')
      const [trip] = await getMyReservations()

      expect(trip).toMatchObject({ propertyTitle: 'Casa del lago', imageId: 'casa-lago.jpg', nights: 4, total: 840, cancellable: true })
      expect(await getReservedDates('casa-del-lago')).toEqual([{ checkIn: trip.checkIn, checkOut: trip.checkOut }])

      await cancelReservation(trip.id)
      expect(await getMyReservations()).toMatchObject([{ status: 'CANCELLED', cancellable: false }])
      expect(await getReservedDates('casa-del-lago')).toEqual([])
    })

    it('reserva fechas libres o contiguas, y rechaza las superpuestas', async () => {
      await enter('guest')

      expect(await createReservation(stay(10, 13))).toMatchObject({ nights: 3, nightlyPrice: 105, total: 315, status: 'CONFIRMED' })
      await expect(createReservation(stay(12, 14))).rejects.toMatchObject({ status: 409 })
      expect(await createReservation(stay(13, 14))).toMatchObject({ nights: 1 })
    })

    it.each([
      ['llegada pasada', stay(-3, 2), 400, 'checkIn'],
      ['más de un año', stay(400, 402), 400, 'checkIn'],
      ['salida antes de la llegada', stay(5, 5), 400, 'checkOut'],
      ['más de 30 noches', stay(5, 36), 400, 'checkOut'],
      ['demasiados huéspedes', stay(5, 6, { guests: 3 }), 400, 'guests'],
      ['propiedad inexistente', stay(5, 6, { propertyId: 'otra' }), 404],
    ])('rechaza: %s', async (_name, reservation, status, field) => {
      await enter('guest')

      const error = await createReservation(reservation).catch((reason) => reason)

      expect(error.status).toBe(status)
      expect(Object.keys(error.errors)).toEqual(field ? [field] : [])
    })

    it('ni el dueño ni un ADMIN reservan', async () => {
      await expect(createReservation(stay(5, 6))).rejects.toMatchObject({ status: 401 })
      await enter('owner')
      await expect(createReservation(stay(5, 6))).rejects.toMatchObject({ status: 403 })
      await enter('admin')
      await expect(createReservation(stay(5, 6))).rejects.toMatchObject({ status: 403 })
    })
  })

  it('borrar un usuario borra sus propiedades y las reservas que tenían', async () => {
    await enter('admin')
    await deleteUser('demo-owner')

    expect(await getAllProperties()).toEqual([])
    await enter('guest')
    expect(await getMyReservations()).toEqual([])
  })

  it('«Reiniciar datos» recupera los datos del principio y cierra la sesión', async () => {
    await enter('owner')
    await deleteProperty('casa-del-lago')

    resetDemo()

    expect(await getSessionUser()).toBeNull()
    expect(await getAllProperties()).toHaveLength(12)
  })

  it.each([
    ['de una versión sin número', { users: [], reservations: [] }],
    ['de otra versión', { version: 0, users: [], properties: [], reservations: [] }],
  ])('empieza de nuevo si los datos guardados son %s', async (_name, saved) => {
    localStorage.setItem('clonair-demo', JSON.stringify(saved))

    expect(await getAllProperties()).toHaveLength(12)
  })

  it('avisa si el navegador no tiene lugar para guardar', async () => {
    await enter('guest')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('', 'QuotaExceededError') })

    await expect(createReservation(stay(5, 6))).rejects.toMatchObject({ status: 413 })
  })

  it('un token que no sirve da 401, y lo que no es de la API sigue su camino', async () => {
    const response = await fetch(`${API_URL}/property`, { headers: { Authorization: 'Bearer viejo' } })
    expect(response.status).toBe(401)

    uninstall()
    const realFetch = vi.spyOn(window, 'fetch').mockResolvedValue(new Response('otra cosa'))
    uninstall = installDemoApi()
    await fetch('https://example.test/')
    expect(realFetch).toHaveBeenCalledWith('https://example.test/', undefined)
  })
})
