import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Descarga un componente la primera vez que hace falta (`wanted`) y después lo conserva.
 * `load` tiene que ser siempre la misma función. Si falla llama a `onFail`, que tiene que dejar `wanted` en false:
 * al volver a pedirlo, se descarga otra vez.
 */
export const useOnDemand = (load, wanted, onFail) => {
  const [Component, setComponent] = useState(null)
  const [failed, setFailed] = useState(false)
  const isLoading = wanted && !Component

  const lastOnFail = useRef(onFail)
  useEffect(() => {
    lastOnFail.current = onFail
  })

  useEffect(() => {
    if (!isLoading) return
    let isCurrent = true
    setFailed(false)
    load().then(
      (loaded) => {
        if (isCurrent) setComponent(() => loaded)
      },
      () => {
        if (!isCurrent) return
        setFailed(true)
        lastOnFail.current()
      },
    )
    return () => { isCurrent = false }
  }, [isLoading, load])

  const dismiss = useCallback(() => setFailed(false), [])

  return { Component, isLoading, failed, dismiss }
}
