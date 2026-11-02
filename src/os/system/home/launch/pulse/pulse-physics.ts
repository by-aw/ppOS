import { springSampler } from '../../../../../lib/spring'
import type { IosSettings, PulseSettings } from '../launch-settings'
import { launchItems, type LaunchOrigin } from '../motion-utils'
import { lerp, openFrame, type WindowFrame } from '../window-frame'
import { collideFrame, collidePair, type Body } from './pulse-collision'
import { freezePulse, layoutCenter, readCircle } from './pulse-converge'

const MAX_STEP = 1 / 30
const SUBSTEPS = 4
const SOLVER_PASSES = 3
const SCALE_RATE = 14
const SETTLE_TAIL = 600

interface Item {
    node: HTMLElement
    body: Body
    scale: number
}

function readOffset(node: HTMLElement) {
    const [x = 0, y = 0] = node.style.translate.split(' ').map((part) => Number.parseFloat(part) || 0)
    return { x, y }
}

function createItem(node: HTMLElement, root: HTMLElement): Item {
    const rest = layoutCenter(node, root)
    const offset = readOffset(node)
    const scale = Number.parseFloat(node.style.scale) || 1
    const circle = readCircle(node, scale)
    return {
        node,
        scale,
        body: { restX: rest.x, restY: rest.y, ...offset, ox: circle.ox, oy: circle.oy, vx: 0, vy: 0, radius: circle.radius },
    }
}

function localFrame(frame: WindowFrame, origin: LaunchOrigin, scale: number): WindowFrame {
    return {
        x: origin.x + (frame.x - origin.x) / scale,
        y: origin.y + (frame.y - origin.y) / scale,
        width: frame.width / scale,
        height: frame.height / scale,
        radius: frame.radius / scale,
    }
}

function integrate(bodies: readonly Body[], stiffness: number, damping: number, dt: number) {
    for (const body of bodies) {
        body.vx += (-stiffness * body.x - damping * body.vx) * dt
        body.vy += (-stiffness * body.y - damping * body.vy) * dt
        body.x += body.vx * dt
        body.y += body.vy * dt
    }
}

export function pushPulse(
    root: HTMLElement,
    pressed: HTMLElement,
    origin: LaunchOrigin,
    settings: PulseSettings,
    ios: IosSettings,
    startTime: number | null,
) {
    freezePulse(root)
    const items = launchItems(root)
        .filter((node) => node !== pressed)
        .map((node) => createItem(node, root))
    const bodies = items.map((item) => item.body)
    const morph = springSampler(ios.spring)
    const omega = (2 * Math.PI) / (settings.push.response / 1000)
    const stiffness = omega * omega
    const damping = 2 * settings.push.dampingRatio * omega
    const start = startTime ?? performance.now()
    let last = start

    const step = (now: number) => {
        if (!root.isConnected || now - start > morph.duration + SETTLE_TAIL) return
        const dt = Math.min((now - last) / 1000, MAX_STEP) / SUBSTEPS
        last = now
        const progress = morph.at(Math.max(0, now - start))
        const frame = localFrame(openFrame(origin, progress), origin, lerp(1, settings.homeScale, progress))
        const ease = 1 - Math.exp(-SCALE_RATE * dt * SUBSTEPS)
        for (const item of items) {
            item.scale += (1 - item.scale) * ease
            const circle = readCircle(item.node, item.scale)
            item.body.radius = circle.radius
            item.body.ox = circle.ox
            item.body.oy = circle.oy
        }

        for (let sub = 0; sub < SUBSTEPS; sub++) {
            integrate(bodies, stiffness, damping, dt)
            for (let pass = 0; pass < SOLVER_PASSES; pass++) {
                for (const body of bodies) collideFrame(body, frame, settings.pushGap)
                for (let i = 0; i < bodies.length; i++) {
                    for (let j = i + 1; j < bodies.length; j++) {
                        const a = bodies[i]
                        const b = bodies[j]
                        if (a && b) collidePair(a, b, 0.5, false)
                    }
                }
            }
        }

        for (const item of items) {
            item.node.style.translate = `${item.body.x}px ${item.body.y}px`
            item.node.style.scale = String(item.scale)
        }
        requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
}
