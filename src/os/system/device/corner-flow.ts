export type ContourPoint = { x: number; y: number }

export function cornerShift(contour: ContourPoint[], edge: number, radius: number, gap: number) {
    const innerRadius = Math.max(1, radius - gap)
    let shift = 0
    for (const point of contour) {
        const dy = Math.max(0, point.y - (edge - radius))
        const boundary = gap >= radius ? gap : dy < innerRadius
            ? radius - Math.sqrt(innerRadius ** 2 - dy ** 2)
            : radius + dy - innerRadius
        shift = Math.max(shift, boundary - point.x)
    }
    return shift
}

/** Scroll position at which the contour reaches a given sideways displacement. */
export function cornerThresholdEdge(contour: ContourPoint[], radius: number, gap: number, cap: number) {
    if (!contour.length) return 0
    let low = Math.min(...contour.map(point => point.y)) - radius - gap
    let high = Math.max(...contour.map(point => point.y)) + radius + gap
    for (let i = 0; i < 24; i++) {
        const edge = (low + high) / 2
        if (cornerShift(contour, edge, radius, gap) > cap) low = edge
        else high = edge
    }
    return (low + high) / 2
}

export function cornerTuck(edge: number, startEdge: number, travel: number) {
    const exit = Math.max(0, Math.min(1, (startEdge - edge) / travel))
    return exit
}

/** Bake the contour once; the browser interpolates transforms on its scroll timeline. */
export function cornerScrollKeyframes(
    geometry: { contour: ContourPoint[]; top: number; bottom: number; startEdge: number },
    viewportHeight: number,
    scrollRange: number,
    settings: { radius: number; gap: number; maxShift: number; tuckDistance: number; drop: number; minScale: number },
    side: 'left' | 'right',
) {
    const { radius, gap, maxShift, tuckDistance, drop, minScale } = settings
    const start = Math.max(0, Math.min(scrollRange, geometry.top - viewportHeight - gap - tuckDistance))
    const end = Math.max(start, Math.min(scrollRange, geometry.bottom + radius + gap - viewportHeight))
    const positions = new Set([0, scrollRange, start, end])
    for (let scroll = start; scroll < end; scroll += 2) positions.add(scroll)
    const row: Keyframe[] = [], content: Keyframe[] = []
    for (const scroll of [...positions].sort((a, b) => a - b)) {
        const edge = scroll + viewportHeight
        const shift = Math.min(maxShift, cornerShift(geometry.contour, edge, radius, gap))
        const tuck = cornerTuck(edge, geometry.startEdge, tuckDistance)
        const offset = scroll / scrollRange
        row.push({ offset, transform: `scale(${1 - (1 - minScale) * tuck})` })
        content.push({ offset, transform: `translate3d(${side === 'right' ? -shift : shift}px, ${drop * tuck}px, 0)` })
    }
    return { row, content }
}
