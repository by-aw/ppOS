export interface PullVector {
    x: number
    y: number
    strength: number
}

const ANCHOR_OFFSET = 22
const MAX_SKEW = 14
const REST_STRETCH = 0.08
const DRAG_STRETCH = 0.14
const MIN_STRETCH = 0.94
const MAX_STRETCH = 1.28

export function pullTransform({ x, y, strength }: PullVector) {
    const stretch = Math.min(MAX_STRETCH, Math.max(MIN_STRETCH, 1 + strength * REST_STRETCH + y * DRAG_STRETCH))
    return `translateY(-${ANCHOR_OFFSET}%) skewX(${x * MAX_SKEW}deg) scaleY(${stretch}) translateY(${ANCHOR_OFFSET}%)`
}
