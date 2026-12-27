import { launchItems, type LaunchOrigin } from '../motion-utils'
import { freezePulse, layoutCenter } from './pulse-converge'
import { stopPushPulse } from './pulse-physics'

export const PULSE_V2_CONTRACT_DURATION = 300
export const PULSE_V2_DURATION = PULSE_V2_CONTRACT_DURATION + 200
export const PULSE_V2_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'
const SAMPLES = 120
const velocities = new WeakMap<HTMLElement, number>()

export function setPulseV2Velocity(node: HTMLElement, velocity: number) {
    velocities.set(node, Math.max(0, velocity))
}

export function pulseV2Release(node: HTMLElement) {
    const velocity = velocities.get(node) ?? 0
    velocities.delete(node)
    return { velocity, energy: 1 - Math.exp(-velocity / 1800) }
}

// Invert the requested timing curve before sampling. Applying CSS easing to
// already sampled springs would distort the wave delays and landing velocity.
export function pulseV2Ease(t: number) {
    if (t <= 0) return 0
    if (t >= 1) return 1
    let lo = 0
    let hi = 1
    for (let i = 0; i < 22; i++) {
        const u = (lo + hi) / 2
        const x = 3 * (1 - u) ** 2 * u * 0.4 + 3 * (1 - u) * u * u * 0.2 + u ** 3
        if (x < t) lo = u
        else hi = u
    }
    const u = (lo + hi) / 2
    return 3 * (1 - u) * u * u + u ** 3
}

export function pulseV2Landing(t: number, energy: number) {
    const contraction = PULSE_V2_CONTRACT_DURATION / PULSE_V2_DURATION
    const p = pulseV2Ease(t / contraction)
    // A compact, smooth lobe has zero slope at both joins. Every amount of
    // swipe energy produces a different overshoot; there are no speed tiers.
    const bounceStart = 0.32 * contraction
    const phase = Math.min(1, Math.max(0, (t - bounceStart) / (1 - bounceStart)))
    const bounce = Math.sin(Math.PI * phase) ** 2
    return { p, remainder: 1 - p - (0.15 + 0.75 * energy) * bounce, bounce }
}

function frames(sample: (t: number) => Keyframe): Keyframe[] {
    return Array.from({ length: SAMPLES + 1 }, (_, i) => ({ ...sample(i / SAMPLES), offset: i / SAMPLES }))
}

function spread(node: HTMLElement, root: HTMLElement, origin: LaunchOrigin) {
    const center = layoutCenter(node, root)
    const dx = center.x - origin.x
    const dy = center.y - origin.y
    return { x: dx * 0.075, y: dy * 0.075, distance: Math.hypot(dx, dy) }
}

export function preparePulseV2Home(root: HTMLElement, iconId: string, origin: LaunchOrigin) {
    freezePulse(root)
    stopPushPulse()
    setPulseV2Velocity(root, 0)
    root.style.scale = '1'
    root.style.filter = ''
    const animations = launchItems(root).filter(node => node.dataset.icon !== iconId).map(node => {
        const target = spread(node, root, origin)
        const computed = getComputedStyle(node)
        const from = { translate: computed.translate, scale: computed.scale }
        node.style.translate = `${target.x}px ${target.y}px`
        node.style.scale = '1.06'
        node.style.setProperty('--icon-press-duration', '0ms')
        return node.animate([from, { translate: node.style.translate, scale: 1.06 }], {
            duration: 450, easing: PULSE_V2_EASING,
        })
    })
    const wallpaper = root.querySelector<HTMLElement>('[data-pulse-wallpaper]')
    if (wallpaper) {
        wallpaper.style.scale = '1.06'
        animations.push(wallpaper.animate([{ scale: 1 }, { scale: 1.06 }], { duration: 450, easing: PULSE_V2_EASING }))
    }
    return animations
}

export function animatePulseV2Home(root: HTMLElement, iconId: string, origin: LaunchOrigin) {
    stopPushPulse()
    const { energy } = pulseV2Release(root)
    const nodes = launchItems(root)
    const maxDistance = Math.max(1, ...nodes.map(node => spread(node, root, origin).distance))
    const animations = nodes.map(node => {
        // The closing splash owns the source slot until the shared landing ends.
        if (node.dataset.icon === iconId) {
            node.style.scale = '1'
            return node.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], { duration: PULSE_V2_DURATION, fill: 'both' })
        }
        const start = spread(node, root, origin)
        const delay = PULSE_V2_CONTRACT_DURATION * (170 / 1500) * start.distance / maxDistance
        node.style.translate = ''
        node.style.scale = '1'
        node.style.setProperty('--icon-press-duration', '0ms')
        return node.animate(frames(t => {
            const local = Math.max(0, (t * PULSE_V2_DURATION - delay) / (PULSE_V2_DURATION - delay))
            const { remainder } = pulseV2Landing(local, energy)
            return { translate: `${start.x * remainder}px ${start.y * remainder}px`, scale: 1 + 0.06 * remainder }
        }), { duration: PULSE_V2_DURATION, easing: 'linear', fill: 'both' })
    })
    // Only the wallpaper zooms as a layer; the icons each own their trajectories.
    root.style.scale = '1'
    root.style.filter = ''
    const wallpaper = root.querySelector<HTMLElement>('[data-pulse-wallpaper]')
    if (wallpaper) {
        wallpaper.style.scale = ''
        animations.push(wallpaper.animate([{ scale: 1.06 }, { scale: 1 }], {
            duration: PULSE_V2_DURATION, easing: PULSE_V2_EASING, fill: 'both',
        }))
    }
    return animations
}
