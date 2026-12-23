const MAX_SIDE = 900

/** Formatos que acepta la API, reconocidos por el contenido y no por el nombre. */
export const isPhoto = async (file) => {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const text = String.fromCharCode(...bytes.slice(0, 12))
  return text.startsWith('\xFF\xD8\xFF') || text.startsWith('\x89PNG') || (text.startsWith('RIFF') && text.endsWith('WEBP'))
}

/** Achica la foto y la devuelve como texto, para que entre en el almacenamiento del navegador. */
export const toStoredPhoto = async (file) => {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  const context = canvas.getContext('2d')
  // El JPEG no tiene transparencia: sin fondo, quedaría negro.
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.75)
}
