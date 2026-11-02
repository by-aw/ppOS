const SCALE = 1.16
const REACH = 1.15
const PUSH = 42

export interface IconMotion {
    x: number
    y: number
    scale: number
    influence: number
    cursorX: number
    cursorY: number
}

export interface IconPlace {
    id: string
    x: number
    y: number
    size: number
}

export const REST_ICON_MOTION: IconMotion = { x: 0, y: 0, scale: 1, influence: 0, cursorX: 0, cursorY: 0 }

export function layoutMotion(places: readonly IconPlace[], cursor: { x: number; y: number } | null) {
    const motions: Record<string, IconMotion> = {}
    if (!cursor || places.length === 0) {
        for (const place of places) motions[place.id] = REST_ICON_MOTION
        return { motions }
    }

    const samples = places.map((place) => {
        const dx = cursor.x - place.x
        const dy = cursor.y - place.y
        const dist = Math.hypot(dx, dy) / place.size
        return {
            ...place,
            dist,
            influence: falloff(dist),
            cursorX: dx / (place.size * 0.5),
            cursorY: dy / (place.size * 0.5),
        }
    })

    for (const sample of samples) {
        let x = 0
        let y = 0
        for (const other of samples) {
            if (other.id === sample.id || other.influence === 0) continue
            const dx = sample.x - other.x
            const dy = sample.y - other.y
            const dist = Math.hypot(dx, dy) || 1
            const weight = other.influence * Math.exp(-dist / (sample.size * 0.9))
            x += (dx / dist) * PUSH * weight
            y += (dy / dist) * PUSH * weight
        }
        motions[sample.id] = {
            x,
            y,
            scale: 1 + (SCALE - 1) * sample.influence,
            influence: sample.influence,
            cursorX: sample.cursorX,
            cursorY: sample.cursorY,
        }
    }

    return { motions }
}

function falloff(distance: number) {
    const t = Math.min(1, Math.max(0, 1 - distance / REACH))
    return t * t * (3 - 2 * t)
}

export function layoutCenter(node: HTMLElement, motion: IconMotion) {
    const rect = node.getBoundingClientRect()
    return {
        x: rect.left + rect.width / 2 - motion.x,
        y: rect.top + rect.height / 2 - motion.y,
        size: rect.width,
    }
}
