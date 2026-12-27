import { REST_ICON_MOTION, type IconMotion } from './icon-motion.ts'

const DURATION = 500
const CHANNELS = ['x', 'y', 'scale', 'influence', 'gazeX', 'gazeY'] as const

type Channel = typeof CHANNELS[number]
type Pose = Record<Channel, number>
type Tween = { from: number; to: number; start: number }
type IconTween = Record<Channel, Tween>

function pose(motion: IconMotion): Pose {
    return {
        x: motion.x,
        y: motion.y,
        scale: motion.scale,
        influence: motion.influence,
        gazeX: motion.cursorX * motion.influence,
        gazeY: motion.cursorY * motion.influence,
    }
}

// The existing cubic-bezier(.22, 1, .36, 1), sampled explicitly so WebKit
// never has to retarget an in-flight CSS transform transition.
function ease(progress: number) {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 16; i++) {
        const t = (lo + hi) / 2
        const x = 3 * (1 - t) ** 2 * t * 0.22 + 3 * (1 - t) * t ** 2 * 0.36 + t ** 3
        if (x < progress) lo = t
        else hi = t
    }
    const t = (lo + hi) / 2
    return 1 - (1 - t) ** 3
}

function value(tween: Tween, now: number) {
    if (tween.from === tween.to || now >= tween.start + DURATION) return tween.to
    if (now <= tween.start) return tween.from
    return tween.from + (tween.to - tween.from) * ease((now - tween.start) / DURATION)
}

export class HoverMotion {
    private icons = new Map<string, IconTween>()

    retarget(motions: Record<string, IconMotion>, now: number) {
        for (const [id, motion] of Object.entries(motions)) {
            const target = pose(motion)
            let icon = this.icons.get(id)
            if (!icon) {
                const rest = pose(REST_ICON_MOTION)
                icon = Object.fromEntries(CHANNELS.map(key => [key, { from: rest[key], to: rest[key], start: now }])) as IconTween
                this.icons.set(id, icon)
            }
            for (const key of CHANNELS) {
                const tween = icon[key]
                if (tween.to === target[key]) continue
                // Always restart from the displayed value, never the old origin.
                icon[key] = { from: value(tween, now), to: target[key], start: now }
            }
        }
    }

    sample(now: number, reducedMotion = false) {
        const motions: Record<string, IconMotion> = {}
        let active = false
        for (const [id, icon] of this.icons) {
            const current = {} as Pose
            for (const key of CHANNELS) {
                const tween = icon[key]
                if (reducedMotion) tween.from = tween.to
                current[key] = value(tween, now)
                if (current[key] !== tween.to) active = true
            }
            const { x, y, scale, influence, gazeX, gazeY } = current
            motions[id] = {
                x, y, scale, influence,
                cursorX: influence === 0 ? 0 : gazeX / influence,
                cursorY: influence === 0 ? 0 : gazeY / influence,
            }
        }
        return { motions, active }
    }
}
