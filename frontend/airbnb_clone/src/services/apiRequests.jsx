import { ApiError } from './apiErrors';
import { API_URL } from './config';

/** Campos que rechazó la API, si la respuesta los nombra. */
async function readFieldErrors(response) {
    try {
        return (await response.json()).errors ?? {}
    } catch {
        return {}
    }
}

/** fetch que lanza ApiError si la API rechaza el pedido o no hay conexión. */
async function requestOrThrow(path, options) {
    let response
    try {
        response = await fetch(`${API_URL}${path}`, options)
    } catch {
        throw new ApiError(0)
    }
    if (!response.ok) {
        throw new ApiError(response.status, response.status === 400 ? await readFieldErrors(response) : {})
    }
    return response
}

async function authenticate(path, userData) {
    const response = await requestOrThrow(path, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData)
    })
    const data = await response.json()
    localStorage.setItem('token', data.token);
}

/** Guarda el token, o lanza ApiError. */
export async function login(userData) {
    await authenticate('/auth/login', userData)
}

/** Crea la cuenta y guarda su token, o lanza ApiError. */
export async function register(userData) {
    await authenticate('/auth/register', userData)
}

export function logout() {
    if (localStorage.getItem('token')) {
        localStorage.removeItem('token');
        console.log('Sesión cerrada correctamente.')
    }
}

/** Arma el multipart que esperan el alta y la edición de una propiedad. */
function toPropertyForm(formData) {
    const form = new FormData();

    for (const key in formData) {
        const value = formData[key];

        if (key === 'images' && Array.isArray(value)) {
            value.forEach((imageObject) => {
                const file = imageObject.file;

                if (file instanceof File) {
                    form.append('images', file);
                }
            });
        } else if (key === 'serviceTypes' && Array.isArray(value)) {
            const selectedServices = value.map(service => service.toString());
            form.append('services', selectedServices.join(','));
        } else if (value instanceof File) {
            form.append(key, value);
        } else if (Array.isArray(value)) {
            value.forEach((item, index) => {
                if (item instanceof File) {
                    form.append(`${key}[${index}]`, item);
                } else {
                    form.append(`${key}[${index}]`, item.toString());
                }
            });
        } else if (typeof value === 'string' || typeof value === 'number') {
            form.append(key, value.toString());
        }
    }

    return form
}

/** Publica la propiedad, o lanza ApiError. */
export async function submitProperty(formData) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    await requestOrThrow('/property', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`
        },
        body: toPropertyForm(formData)
    });
}

/** Guarda los cambios de la propiedad, o lanza ApiError. Sin fotos nuevas, la API conserva las que tiene. */
export async function updateProperty(id, formData) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    await requestOrThrow(`/property/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`
        },
        body: toPropertyForm(formData)
    })
}

/** Mail del usuario según el token, o null si no se puede leer. No valida la firma: eso lo hace la API. */
function getUsernameFromToken(token) {
    try {
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        const bytes = Uint8Array.from(atob(payload), (char) => char.charCodeAt(0))
        return JSON.parse(new TextDecoder().decode(bytes)).sub ?? null
    } catch {
        return null
    }
}

/**
 * Perfil del usuario del token guardado, o null si no hay token.
 * Si el token venció o no sirve, lo borra y lanza ApiError 401; ante otro error lo conserva.
 */
export async function getSessionUser() {
    const token = localStorage.getItem('token')
    if (!token) return null

    try {
        const username = getUsernameFromToken(token)
        if (!username) throw new ApiError(401)

        const response = await requestOrThrow(`/user/username/${encodeURIComponent(username)}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        return await response.json()
    } catch (error) {
        // Mientras se esperaba la respuesta pudo iniciarse otra sesión: su token no se toca.
        if (error.status === 401 && localStorage.getItem('token') === token) logout()
        throw error
    }
}

/** Guarda los datos del perfil propio y devuelve el perfil actualizado, o lanza ApiError. */
export async function updateProfile(id, profile) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    const response = await requestOrThrow(`/user/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(profile)
    })
    return await response.json()
}

/** Borra la cuenta con sus propiedades, o lanza ApiError. */
export async function deleteUser (id) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    await requestOrThrow(`/user/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
}

export async function getAllUsers () {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    try {
        const response = await fetch(`${API_URL}/user`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })

        if(response.ok){
            const data = await response.json()
            return data
        } else {
            console.error('error de respuesta');
        }
        
    } catch (error) {
        console.error('Error de red:', error);
    }
}

export async function getUser (username) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''

    try {
        const response = await fetch(`${API_URL}/user/username/${username}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })

        if(response.ok){
            const data = await response.json()
            return data
        } else {
            console.error('error de respuesta');
        }
        
        } catch (error) {
            console.error('Error de red:', error);
        }
}

export async function getAllProperties () {
    try {
        const response = await fetch(`${API_URL}/property`, {
            method: 'GET',
            headers: {
            }
        })

        if(response.ok){
            const data = await response.json()
            return data
        } else {
            console.error('error de respuesta');
        }
        
    } catch (error) {
        console.error('Error de red:', error);
    }
}

/** Propiedad por id, o lanza ApiError (404 si no existe o está inactiva y es ajena). */
export async function getProperty (id) {
    const path = `/property/${encodeURIComponent(id)}`
    const token = localStorage.getItem('token')
    if (!token) return (await requestOrThrow(path)).json()

    try {
        // Con el token, el dueño también ve sus propiedades inactivas.
        const response = await requestOrThrow(path, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })
        return await response.json()
    } catch (error) {
        // El detalle es público: un token vencido no impide verlo.
        if (error.status !== 401) throw error
        return (await requestOrThrow(path)).json()
    }
}

/** Propiedades de un usuario, o lanza ApiError. Las inactivas solo llegan con el token de su dueño o de un ADMIN. */
export async function getPropertiesByUserId (userId) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    const response = await requestOrThrow(`/property/user/${userId}`, {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    return await response.json()
}

/** Borra la propiedad, o lanza ApiError. */
export async function deleteProperty (id) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    await requestOrThrow(`/property/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
}

/** Fechas ocupadas de una propiedad: [{ checkIn, checkOut }], o lanza ApiError. Es público. */
export async function getReservedDates (propertyId) {
    return (await requestOrThrow(`/property/${encodeURIComponent(propertyId)}/reserved-dates`)).json()
}

/** Reserva { propertyId, checkIn, checkOut, guests } y devuelve la reserva, o lanza ApiError. */
export async function createReservation (reservation) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    const response = await requestOrThrow('/reservation', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(reservation)
    })
    return await response.json()
}

/** Reservas propias por fecha de llegada, incluidas las canceladas, o lanza ApiError. */
export async function getMyReservations () {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    const response = await requestOrThrow('/reservation/mine', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
    return await response.json()
}

/** Cancela una reserva propia, o lanza ApiError. */
export async function cancelReservation (id) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''
    await requestOrThrow(`/reservation/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    })
}

export async function getImageUrlById (id) {
    const token = localStorage.getItem('token') ? localStorage.getItem('token') : ''

    try {
        const response = await fetch(`${API_URL}/img/${id}`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        })

        if(response.ok){
            const blob = await response.blob();
            const imageUrl = URL.createObjectURL(blob);
            console.log('URL de la imagen:', imageUrl);
            return imageUrl;
        } else {
            console.error('error de respuesta');
        }
        
        } catch (error) {
            console.error('Error de red:', error);
        }
}
