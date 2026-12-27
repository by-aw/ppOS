import { springTiming } from '../../../../../lib/spring'
import type { PulseSettings } from '../launch-settings'
import { launchItems } from '../motion-utils'
import { collidePair, type Body } from './pulse-collision'

const REST: Keyframe = { translate: '0px 0px', scale: 1 }
const NONE = 'none'
const MAX_TRAVEL = 6
const PACK_REACH = 40
const HOLD = 1_000_000
const EASE = bezier(0.22, 1, 0.36, 1)

interface Run {
    cancel: () => void
}

interface Mover {
    node: HTMLElement
    effect: KeyframeEffect | null
    body: Body
    fromScale: number
    toScale: number
    fromX: number
    fromY: number
    toX: number
    toY: number
    goalX: number
    goalY: number
    markX: number
    markY: number
    pull: number
    pinned: boolean
}

const runs = new WeakMap<HTMLElement, Run>()

function transformParts(transform: string) {
    if (transform === 'none') return { x: 0, y: 0, scale: 1 }
    const matrix = new DOMMatrix(transform)
    return { x: matrix.e, y: matrix.f, scale: Math.hypot(matrix.a, matrix.b) || 1 }
}

export function readCircle(node: HTMLElement, pulseScale: number) {
    const hover = transformParts(getComputedStyle(node).transform)
    const surface = node.firstElementChild
    let local = Math.min(node.offsetWidth, node.offsetHeight) / 2
    if (surface instanceof HTMLElement) {
        const scale = transformParts(getComputedStyle(surface).transform).scale
        local = (Math.min(surface.offsetWidth, surface.offsetHeight) * scale) / 2
    }
    return { ox: hover.x * pulseScale, oy: hover.y * pulseScale, radius: local * pulseScale }
}

export function layoutCenter(item: HTMLElement, root: HTMLElement) {
    let x = item.offsetWidth / 2
    let y = item.offsetHeight / 2
    let node: Element | null = item
    while (node instanceof HTMLElement && node !== root) {
        x += node.offsetLeft
        y += node.offsetTop
        node = node.offsetParent
    }
    return { x, y }
}

function currentFrame(item: HTMLElement): Keyframe {
    const { translate, scale } = getComputedStyle(item)
    return { translate: translate === NONE ? REST.translate : translate, scale: scale === NONE ? REST.scale : scale }
}

function readPose(item: HTMLElement) {
    const frame = currentFrame(item)
    const scale = Number.parseFloat(String(frame.scale))
    const [x = 0, y = 0] = String(frame.translate)
        .split(' ')
        .map((part) => Number.parseFloat(part) || 0)
    return { frame, x, y, scale: Number.isFinite(scale) ? scale : 1 }
}

function take(root: HTMLElement) {
    const run = runs.get(root)
    runs.delete(root)
    run?.cancel()
}

function retarget(root: HTMLElement, target: (item: HTMLElement) => Keyframe, timing: KeyframeAnimationOptions) {
    const frames = launchItems(root).map((item) => ({ item, from: currentFrame(item), to: target(item) }))
    take(root)
    const animations = frames.map(({ item, from, to }) => item.animate([from, to], timing))
    runs.set(root, {
        cancel() {
            for (const animation of animations) animation.cancel()
        },
    })
}

function shareOf(a: Mover, b: Mover) {
    if (a.pinned) return 0
    if (b.pinned) return 1
    return 0.5
}

function pack(movers: readonly Mover[], portion: number) {
    if (portion <= 0) return
    const amount = Math.min(1, portion)
    for (let i = 0; i < movers.length; i++) {
        for (let j = i + 1; j < movers.length; j++) {
            const a = movers[i]
            const b = movers[j]
            if (!a || !b || Math.min(a.pull, b.pull) <= 0) continue
            const dx = b.body.restX + b.body.x + b.body.ox - (a.body.restX + a.body.x + a.body.ox)
            const dy = b.body.restY + b.body.y + b.body.oy - (a.body.restY + a.body.y + a.body.oy)
            const distance = Math.hypot(dx, dy)
            if (distance === 0) continue
            const gap = distance - a.body.radius - b.body.radius
            if (gap <= 0 || gap > PACK_REACH) continue
            const shift = gap * amount
            const nx = dx / distance
            const ny = dy / distance
            const share = shareOf(a, b)
            if (share > 0) {
                a.body.x += nx * shift * share
                a.body.y += ny * shift * share
            }
            if (share < 1) {
                b.body.x -= nx * shift * (1 - share)
                b.body.y -= ny * shift * (1 - share)
            }
        }
    }
}

function collide(movers: readonly Mover[]) {
    for (let i = 0; i < movers.length; i++) {
        for (let j = i + 1; j < movers.length; j++) {
            const a = movers[i]
            const b = movers[j]
            if (!a || !b || (a.pinned && b.pinned)) continue
            collidePair(a.body, b.body, shareOf(a, b), false)
        }
    }
}

function solve(movers: readonly Mover[]) {
    for (let step = 0; step < 4; step++) collide(movers)
}

function placedScale(mover: Mover, t: number) {
    return mover.fromScale + (mover.toScale - mover.fromScale) * t
}

function follow(movers: readonly Mover[], t: number, portion: number) {
    let travel = 0
    for (const mover of movers) {
        const scale = placedScale(mover, t)
        const circle = readCircle(mover.node, scale)
        mover.body.radius = circle.radius
        mover.body.ox = circle.ox
        mover.body.oy = circle.oy
        mover.goalX = mover.fromX + (mover.toX - mover.fromX) * t
        mover.goalY = mover.fromY + (mover.toY - mover.fromY) * t
        if (mover.pinned) {
            mover.body.x = mover.goalX
            mover.body.y = mover.goalY
            mover.markX = mover.goalX
            mover.markY = mover.goalY
            continue
        }
        travel = Math.max(travel, Math.hypot(mover.goalX - mover.markX, mover.goalY - mover.markY))
    }
    const pieces = Math.max(1, Math.ceil(travel / MAX_TRAVEL))
    for (let piece = 1; piece <= pieces; piece++) {
        const share = 1 / (pieces - piece + 1)
        for (const mover of movers) {
            if (mover.pinned) continue
            const dx = (mover.goalX - mover.markX) * share
            const dy = (mover.goalY - mover.markY) * share
            mover.body.x += dx
            mover.body.y += dy
            mover.markX += dx
            mover.markY += dy
        }
        solve(movers)
    }
    pack(movers, portion)
    solve(movers)
}

function paint(movers: readonly Mover[], t: number) {
    for (const mover of movers) {
        const frame: Keyframe = {
            translate: `${mover.body.x}px ${mover.body.y}px`,
            scale: placedScale(mover, t),
        }
        mover.effect?.setKeyframes([frame, frame])
    }
}

export function pressPulse(root: HTMLElement, pressed: HTMLElement, settings: PulseSettings) {
    const pull = (distance: number) => settings.convergeStrength * Math.exp(-distance / settings.convergeReach)
    const focus = layoutCenter(pressed, root)
    const snapshots = launchItems(root).map((node) => {
        const rest = layoutCenter(node, root)
        const dx = focus.x - rest.x
        const dy = focus.y - rest.y
        const pose = readPose(node)
        const distance = Math.hypot(dx, dy)
        const k = pull(distance)
        // Match the pull's reach while keeping press depth independent of pull strength.
        const pressDepth = node === pressed ? 1.75 : Math.exp(-distance / settings.convergeReach)
        const toScale = Math.max(0.1, 1 + (settings.convergeScale - 1) * pressDepth)
        const circle = readCircle(node, pose.scale)
        return { node, pose, rest, pinned: node === pressed, toScale, toX: dx * k, toY: dy * k, pull: k, circle }
    })
    take(root)

    const animations: Animation[] = []
    const movers = snapshots.map((snap) => {
        const animation = snap.node.animate([snap.pose.frame, snap.pose.frame], { duration: HOLD, fill: 'both' })
        animations.push(animation)
        const effect = animation.effect
        return {
            node: snap.node,
            effect: effect instanceof KeyframeEffect ? effect : null,
            pinned: snap.pinned,
            fromScale: snap.pose.scale,
            toScale: snap.toScale,
            fromX: snap.pose.x,
            fromY: snap.pose.y,
            toX: snap.toX,
            toY: snap.toY,
            goalX: snap.pose.x,
            goalY: snap.pose.y,
            markX: snap.pose.x,
            markY: snap.pose.y,
            pull: snap.pull,
            body: {
                restX: snap.rest.x,
                restY: snap.rest.y,
                x: snap.pose.x,
                y: snap.pose.y,
                ox: snap.circle.ox,
                oy: snap.circle.oy,
                vx: 0,
                vy: 0,
                radius: snap.circle.radius,
            },
        }
    })
    const duration = settings.convergeDuration
    const start = performance.now()
    let eased = 0
    let last = start
    let stopped = false
    let handle = 0
    const step = (now: number) => {
        if (stopped || !root.isConnected) return
        const linear = duration <= 0 ? 1 : Math.min(1, (now - start) / duration)
        const t = EASE(linear)
        const dt = now - last
        last = now
        const portion = eased >= 1 ? 1 - Math.exp(-dt / 180) : Math.max(0, (t - eased) / (1 - eased))
        follow(movers, t, portion)
        paint(movers, t)
        eased = t
        handle = requestAnimationFrame(step)
    }
    handle = requestAnimationFrame(step)
    runs.set(root, {
        cancel() {
            stopped = true
            cancelAnimationFrame(handle)
            for (const animation of animations) animation.cancel()
        },
    })
}

export function freezePulse(root: HTMLElement) {
    const frames = launchItems(root).map((item) => ({ item, frame: currentFrame(item) }))
    take(root)
    for (const { item, frame } of frames) {
        item.style.translate = String(frame.translate)
        item.style.scale = String(frame.scale)
    }
}

export function releasePulse(root: HTMLElement, settings: PulseSettings) {
    if (!runs.has(root)) return
    retarget(root, () => REST, springTiming(settings.release))
}

function bezier(x1: number, y1: number, x2: number, y2: number) {
    const cx = 3 * x1
    const bx = 3 * (x2 - x1) - cx
    const ax = 1 - cx - bx
    const cy = 3 * y1
    const by = 3 * (y2 - y1) - cy
    const ay = 1 - cy - by
    const xAt = (t: number) => ((ax * t + bx) * t + cx) * t
    const slope = (t: number) => (3 * ax * t + 2 * bx) * t + cx
    return (x: number) => {
        if (x <= 0 || x >= 1) return x <= 0 ? 0 : 1
        let t = x
        for (let i = 0; i < 6; i++) {
            const dx = slope(t)
            if (dx === 0) break
            t = Math.min(1, Math.max(0, t - (xAt(t) - x) / dx))
        }
        return ((ay * t + by) * t + cy) * t
    }
}
