/**
 * Pasa el foco a un aviso y lo deja a la vista, aunque la página se haya acortado recién.
 * WebKit desplaza después de `focus()`, y si en ese momento la página se acorta y recorta la posición, no lo hace:
 * `scrollIntoView` mide y desplaza en el acto. El aviso necesita `scroll-mt-*` para no quedar detrás del encabezado fijo.
 */
export const focusNotice = (notice) => {
  notice?.focus()
  notice?.scrollIntoView({ block: 'nearest' })
}
