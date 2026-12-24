import { useCallback, useEffect, useRef, useState } from 'react'

/** Devuelve una función que dice si la persona, desde ahora, pasó a otra parte de la página. */
const watchFocus = () => {
  const { activeElement: opener, location: { pathname } } = document
  return () => {
    const { activeElement } = document
    // body: Safari no enfoca los botones al hacer clic.
    const isElsewhere = activeElement !== opener && activeElement !== document.body
    return isElsewhere || document.location.pathname !== pathname
  }
}

/**
 * Descarga un componente la primera vez que hace falta y después lo conserva.
 * `load` tiene que ser siempre la misma función. `wanted` es lo que se pidió abrir, o un valor falso.
 * `onCancel` tiene que dejarlo en falso: se llama si la descarga falla, y entonces pedirlo otra vez la repite, o si al llegar
 * la persona ya está en otra cosa, para no abrirle nada encima.
 */
export const useOnDemand = (load, wanted, onCancel) => {
  const [Component, setComponent] = useState(null)
  const [failed, setFailed] = useState(false)
  const pending = !Component && wanted

  const lastOnCancel = useRef(onCancel)
  useEffect(() => {
    lastOnCancel.current = onCancel
  })

  useEffect(() => {
    if (!pending) return
    let isCurrent = true
    const hasMovedOn = watchFocus()
    setFailed(false)
    load().then(
      (loaded) => {
        if (!isCurrent) return
        setComponent(() => loaded)
        if (hasMovedOn()) lastOnCancel.current()
      },
      () => {
        if (!isCurrent) return
        setFailed(true)
        lastOnCancel.current()
      },
    )
    return () => { isCurrent = false }
  }, [pending, load])

  const dismiss = useCallback(() => setFailed(false), [])

  return { Component, isLoading: Boolean(pending), failed, dismiss }
}
