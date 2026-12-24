// Descarga cada archivo antes de importarlo.
const HELPER = `const downloadCode = (files) => Promise.all(files.map(async (file) => {
  const response = await fetch(file)
  if (!response.ok) throw new Error(file + ': ' + response.status)
  await response.arrayBuffer()
}));
`

/** Los archivos que carga `fileName`, él incluido, salvo los que ya están en `loaded`. */
const filesOf = (bundle, fileName, loaded = new Set(), files = new Set()) => {
  if (loaded.has(fileName) || files.has(fileName)) return files
  files.add(fileName)
  bundle[fileName].imports.forEach((name) => filesOf(bundle, name, loaded, files))
  return files
}

/**
 * Hace que un `import()` que falló se pueda repetir. Hay navegadores (Chrome 153, por ejemplo) que recuerdan un módulo que no llegó
 * y no lo vuelven a pedir hasta recargar la página. En el build, los archivos se bajan primero con `fetch`, que no deja ese rastro:
 * recién cuando están todos en la caché se importan. En desarrollo no actúa.
 */
export const retryableImports = () => {
  let base

  return {
    name: 'clonair-retryable-imports',
    apply: 'build',
    // La precarga de Vite deja el mismo rastro que `import()`, y ya no hace falta.
    config: () => ({ build: { modulePreload: { resolveDependencies: (_file, files, { hostType }) => (hostType === 'js' ? [] : files) } } }),
    configResolved: (config) => { base = config.base },

    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const chunk of Object.values(bundle)) {
          if (chunk.type !== 'chunk' || chunk.dynamicImports.length === 0) continue
          const loaded = filesOf(bundle, chunk.fileName)
          for (const target of new Set(chunk.dynamicImports)) {
            const call = `import("./${target.split('/').pop()}")`
            if (!chunk.code.includes(call)) this.error(`No se encontró ${call} en ${chunk.fileName}: revisá retry.vite.js`)
            const files = [...filesOf(bundle, target, loaded)].map((file) => base + file)
            chunk.code = chunk.code.replaceAll(call, () => `downloadCode(${JSON.stringify(files)}).then(() => ${call})`)
          }
          chunk.code = HELPER + chunk.code
        }
      },
    },
  }
}
