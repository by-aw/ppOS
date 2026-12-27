import type { Pane } from 'tweakpane'

const PANE_INSET = '8px'
const PANE_WIDTH = '272px'
const EXPANDED_KEY = 'ppos:pane-expanded'

function readExpanded(): Record<string, boolean> {
    try {
        const raw = localStorage.getItem(EXPANDED_KEY)
        if (!raw) return {}
        const parsed: unknown = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object') return {}
        const result: Record<string, boolean> = {}
        for (const [key, value] of Object.entries(parsed)) {
            if (typeof value === 'boolean') result[key] = value
        }
        return result
    } catch {
        return {}
    }
}

function writeExpanded(title: string, expanded: boolean) {
    const next = readExpanded()
    next[title] = expanded
    localStorage.setItem(EXPANDED_KEY, JSON.stringify(next))
}

export function placePane(pane: Pane, side: 'left' | 'right', edge: 'top' | 'bottom' = 'top') {
    const { style } = pane.element
    style.position = 'fixed'
    style[edge] = PANE_INSET
    style[side] = PANE_INSET
    style.zIndex = '40'
    style.width = PANE_WIDTH
    style.maxHeight = `calc(100vh - ${PANE_INSET} * 2)`
    style.overflow = 'auto'

    const title = pane.title
    if (!title) return
    const saved = readExpanded()[title]
    if (typeof saved === 'boolean') pane.expanded = saved
    pane.on('fold', (event) => {
        writeExpanded(title, event.expanded)
    })
}
