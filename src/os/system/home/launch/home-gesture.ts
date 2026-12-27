import { SCREEN_CORNER_RADIUS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../device/dimensions'

const TOP_GAP_LIMIT = 72
const TOP_GAP_GAIN = 0.38
const BOTTOM_GAP_LIMIT = SCREEN_HEIGHT * 0.58
const BOTTOM_GAP_GAIN = 0.86
const SIDE_LIMIT = 64
const SIDE_GAIN = 0.32
const RADIUS_BLOOM = 48
const RADIUS_RATIO = 0.34
const SHADOW_RANGE = 0.07
const DISMISS_DISTANCE = SCREEN_HEIGHT * 0.18
const FLICK_VELOCITY = 1350
const PROJECT_SECONDS = 0.2

export interface CardPose {
    x: number
    y: number
    scale: number
    radius: number
    shadow: number
    opacity: number
}

export interface GestureDrag {
    dx: number
    dy: number
}

function rubberBand(offset: number, limit: number, gain: number) {
    if (offset === 0 || limit <= 0) return 0
    const distance = Math.abs(offset) * gain
    return Math.sign(offset) * ((distance * limit) / (distance + limit))
}

function clamp(value: number, max = 1) {
    return Math.min(max, Math.max(0, value))
}

export function cardPose(dx: number, dy: number): CardPose {
    const up = Math.max(0, -dy)
    const topGap = rubberBand(up, TOP_GAP_LIMIT, TOP_GAP_GAIN)
    const bottomGap = rubberBand(up, BOTTOM_GAP_LIMIT, BOTTOM_GAP_GAIN)
    const scale = 1 - (topGap + bottomGap) / SCREEN_HEIGHT
    const bloom = SCREEN_CORNER_RADIUS + clamp((1 - scale) / 0.28) * RADIUS_BLOOM
    const radius = Math.max(SCREEN_CORNER_RADIUS, Math.min(bloom, SCREEN_WIDTH * scale * RADIUS_RATIO))
    return {
        x: up === 0 ? 0 : rubberBand(dx, SIDE_LIMIT, SIDE_GAIN),
        y: (topGap - bottomGap) / 2,
        scale,
        radius,
        shadow: clamp((1 - scale) / SHADOW_RANGE),
        opacity: 1,
    }
}

export function shouldCommit(dy: number, velocityUp: number) {
    const projected = Math.max(0, -dy) + velocityUp * PROJECT_SECONDS
    return projected > DISMISS_DISTANCE || velocityUp > FLICK_VELOCITY
}

export function dragMatching(pose: CardPose): GestureDrag {
    if (pose.scale >= 0.999) return { dx: 0, dy: 0 }
    let low = 0
    let high = SCREEN_HEIGHT
    for (let step = 0; step < 18; step++) {
        const mid = (low + high) / 2
        if (cardPose(0, -mid).scale > pose.scale) low = mid
        else high = mid
    }
    const up = (low + high) / 2
    let xLow = -SCREEN_WIDTH
    let xHigh = SCREEN_WIDTH
    for (let step = 0; step < 18; step++) {
        const mid = (xLow + xHigh) / 2
        if (cardPose(mid, -up).x < pose.x) xLow = mid
        else xHigh = mid
    }
    return { dx: (xLow + xHigh) / 2, dy: -up }
}
