import { expect, it, vi } from 'vitest'
import { toStoredPhoto } from './photos'

// jsdom no dibuja: acá se comprueban las medidas y el fondo; la foto real, en e2e/demo-tests.
const store = async (width, height) => {
  const steps = []
  const context = {
    fillRect: (...area) => steps.push(['fondo', context.fillStyle, ...area]),
    drawImage: (_image, ...area) => steps.push(['foto', ...area]),
  }
  vi.stubGlobal('createImageBitmap', async () => ({ width, height }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation((type) => `data:${type}`)
  try {
    return { stored: await toStoredPhoto(new File([], 'foto.png')), steps }
  } finally {
    vi.unstubAllGlobals()
  }
}

it('achica la foto a 900 px de lado, sobre un fondo blanco', async () => {
  const { stored, steps } = await store(1800, 1200)

  expect(stored).toBe('data:image/jpeg')
  expect(steps).toEqual([['fondo', '#fff', 0, 0, 900, 600], ['foto', 0, 0, 900, 600]])
})

it('no agranda una foto chica', async () => {
  expect((await store(300, 200)).steps[1]).toEqual(['foto', 0, 0, 300, 200])
})
