import type { Pane } from 'tweakpane'

const PANE_INSET = '8px'
const PANE_WIDTH = '272px'

export function placePane(pane: Pane, side: 'left' | 'right', edge: 'top' | 'bottom' = 'top') {
    const { style } = pane.element
    style.position = 'fixed'
    style[edge] = PANE_INSET
    style[side] = PANE_INSET
    style.zIndex = '40'
    style.width = PANE_WIDTH
    style.maxHeight = `calc(100vh - ${PANE_INSET} * 2)`
    style.overflow = 'auto'
}
