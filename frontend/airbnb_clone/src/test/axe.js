import axe from 'axe-core'

/**
 * Fallas críticas o serias de axe (WCAG 2 A y AA) como «regla: elementos»; vacío si no hay.
 * jsdom no calcula estilos: el contraste y lo que se oculta por ancho se miran en un navegador.
 */
export const seriousViolations = async (container = document.body) => {
  const { violations } = await axe.run(container, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'],
    rules: { 'color-contrast': { enabled: false } },
  })
  return violations
    .filter(({ impact }) => impact === 'critical' || impact === 'serious')
    .map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(' ')).join(', ')}`)
}
