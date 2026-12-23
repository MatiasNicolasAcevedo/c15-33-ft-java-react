import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Carga datos al montar la pantalla y cada vez que cambia `load` (memoizala con useCallback).
 * `load` tiene que lanzar si falla. Solo vale la última carga: una respuesta tardía se descarta.
 */
export const useLoad = (load) => {
  const [result, setResult] = useState({ loading: true })
  const lastLoad = useRef(0)

  const reload = useCallback(async () => {
    const current = ++lastLoad.current
    setResult({ loading: true })
    let next
    try {
      next = { loading: false, data: await load() }
    } catch (error) {
      next = { loading: false, error }
    }
    if (current === lastLoad.current) setResult(next)
  }, [load])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...result, reload }
}
