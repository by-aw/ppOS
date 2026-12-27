import { useLayoutEffect, type RefObject } from 'react'

interface Lines {
    count: number
    widest: number
}

function measure(span: HTMLElement): Lines | null {
    const range = document.createRange()
    range.selectNodeContents(span)
    const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0)
    const box = span.getBoundingClientRect()
    if (!rects.length || box.width <= 0 || span.offsetWidth <= 0) return null
    const scale = box.width / span.offsetWidth
    return { count: rects.length, widest: Math.max(...rects.map(rect => rect.width)) / scale }
}

function tightenBubble(bubble: HTMLElement) {
    const span = bubble.querySelector(':scope > span')
    if (!(span instanceof HTMLElement)) return
    bubble.style.width = ''
    bubble.classList.remove('wrapped-bubble')
    const open = measure(span)
    if (!open || open.count < 2) return
    bubble.classList.add('wrapped-bubble')
    const before = measure(span)
    if (!before || before.count < 2) {
        bubble.classList.remove('wrapped-bubble')
        return
    }
    if (span.offsetWidth - before.widest <= 1) return
    const style = getComputedStyle(bubble)
    const extra = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
    bubble.style.width = `${Math.ceil(before.widest + extra + 1)}px`
    const after = measure(span)
    if (!after || after.count !== before.count || after.widest > before.widest + 1) bubble.style.width = ''
}

export function useTightBubble(ref: RefObject<HTMLElement | null>, text?: string) {
    useLayoutEffect(() => {
        const bubble = ref.current
        if (!bubble) return
        let alive = true
        const fit = () => { if (alive) tightenBubble(bubble) }
        fit()
        const fonts = document.fonts
        void fonts.ready.then(fit)
        fonts.addEventListener('loadingdone', fit)
        return () => {
            alive = false
            fonts.removeEventListener('loadingdone', fit)
            bubble.style.width = ''
            bubble.classList.remove('wrapped-bubble')
        }
    }, [text])
}
