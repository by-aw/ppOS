import { springSampler } from '../../../../../lib/spring'
import { SCREEN_CORNER_RADIUS, SCREEN_WIDTH } from '../../../device/dimensions'
import type { IosSettings, PulseSettings } from '../launch-settings'
import { launchItems, type LaunchOrigin } from '../motion-utils'
import { lerp, openFrame, type WindowFrame } from '../window-frame'
import { collideFrame, collidePair, type Body } from './pulse-collision'
import { freezePulse, layoutCenter, readCircle } from './pulse-converge'

const PHYSICS_STEP = 1000 / 240
const SOLVER_PASSES = 3
const SCALE_RATE = 14
const SETTLE_TAIL = 600
const RETURN_SAMPLES = 64
const RETURN_SETTLE_START = 0.46
const RETURN_SETTLE_LIMIT = 0.7
const RETURN_SETTLE_END = 0.78

interface Item {
    node: HTMLElement
    body: Body
    scale: number
    edgeRadius: number
    hoverX: number
    hoverY: number
}

interface Pose {
    x: number
    y: number
    scale: number
}

interface PushSample {
    t: number
    progress: number
    poses: Pose[]
}

interface PushRecording {
    keys: string[]
    duration: number
    samples: PushSample[]
}

let recording: PushRecording | null = null
let pushGeneration = 0

export function stopPushPulse() {
    pushGeneration += 1
}

export function resetPulse(root: HTMLElement) {
    stopPushPulse()
    for (const node of launchItems(root)) {
        node.style.translate = ''
        node.style.scale = ''
        node.style.removeProperty('--icon-press-duration')
    }
}

function itemKey(node: HTMLElement) {
    return node.dataset.icon ?? 'dock'
}

function readOffset(node: HTMLElement) {
    const [x = 0, y = 0] = node.style.translate.split(' ').map((part) => Number.parseFloat(part) || 0)
    return { x, y }
}

function createItem(node: HTMLElement, root: HTMLElement): Item {
    const rest = layoutCenter(node, root)
    const offset = readOffset(node)
    const scale = Number.parseFloat(node.style.scale) || 1
    const circle = readCircle(node, 1)
    return {
        node,
        scale,
        edgeRadius: circle.radius,
        hoverX: circle.ox,
        hoverY: circle.oy,
        body: {
            restX: rest.x, restY: rest.y, ...offset,
            ox: circle.ox * scale, oy: circle.oy * scale,
            vx: 0, vy: 0, radius: circle.radius * scale,
        },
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

function availableRadius(x: number, y: number, screen: DOMRect) {
    const corner = (SCREEN_CORNER_RADIUS * screen.width) / SCREEN_WIDTH
    const qx = Math.abs(x - screen.width / 2) - (screen.width / 2 - corner)
    const qy = Math.abs(y - screen.height / 2) - (screen.height / 2 - corner)
    const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
    const inside = Math.min(Math.max(qx, qy), 0)
    return Math.max(0, corner - outside - inside)
}

function fitRenderedEdges(root: HTMLElement, entries: readonly { node: HTMLElement; scale: number; radius: number }[]) {
    const screen = root.parentElement?.getBoundingClientRect()
    if (!screen) return
    const rootScale = root.offsetWidth > 0 ? root.getBoundingClientRect().width / root.offsetWidth : 1
    const centers = entries.map((entry) => {
        const rect = entry.node.getBoundingClientRect()
        return { x: rect.x + rect.width / 2 - screen.x, y: rect.y + rect.height / 2 - screen.y }
    })
    for (let index = 0; index < entries.length; index++) {
        const entry = entries[index]
        const center = centers[index]
        if (!entry || !center) continue
        const radius = entry.radius * rootScale * entry.scale
        const ratio = radius > 0 ? availableRadius(center.x, center.y, screen) / radius : 0
        const factor = Math.min(1, ratio)
        entry.node.style.setProperty('--icon-press-duration', '0ms')
        entry.node.style.scale = String(entry.scale * factor)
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

export function pulseReturnTiming(settings: PulseSettings, ios: IosSettings) {
    const closeDuration = springSampler(ios.spring).duration
    const releaseDuration = springSampler(settings.release).duration
    const settleStart = closeDuration * RETURN_SETTLE_START
    const settleDuration = Math.min(releaseDuration, closeDuration * RETURN_SETTLE_LIMIT)
    return { closeDuration, settleStart, settleDuration, duration: settleStart + settleDuration }
}

function poseAt(samples: readonly PushSample[], index: number, progress: number): Pose | null {
    const first = samples[0]
    const last = samples[samples.length - 1]
    if (!first || !last) return null
    if (progress <= first.progress) return first.poses[index] ?? null
    if (progress >= last.progress) return last.poses[index] ?? null
    for (let sampleIndex = 1; sampleIndex < samples.length; sampleIndex++) {
        const to = samples[sampleIndex]
        const from = samples[sampleIndex - 1]
        if (!to || !from || progress > to.progress) continue
        const a = from.poses[index]
        const b = to.poses[index]
        if (!a || !b) return null
        const span = to.progress - from.progress
        const t = span <= 0 ? 1 : (progress - from.progress) / span
        return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), scale: lerp(a.scale, b.scale, t) }
    }
    return last.poses[index] ?? null
}

function settleProgress(progress: number) {
    const t = Math.min(1, progress / RETURN_SETTLE_END)
    return 1 - (1 - t) ** 3
}

export function preparePushPulse(
    root: HTMLElement,
    pressed: HTMLElement,
    origin: LaunchOrigin,
    settings: PulseSettings,
    ios: IosSettings,
) {
    freezePulse(root)
    const generation = ++pushGeneration
    const items = launchItems(root)
        .filter((node) => node !== pressed)
        .map((node) => createItem(node, root))
    const bodies = items.map((item) => item.body)
    const morph = springSampler(ios.spring)
    const omega = (2 * Math.PI) / (settings.push.response / 1000)
    const stiffness = omega * omega
    const damping = 2 * settings.push.dampingRatio * omega
    return (startTime: number | null) => {
        if (generation !== pushGeneration) return
        const start = startTime ?? performance.now()
        let stepIndex = 0
        const samples: PushSample[] = []
        recording = { keys: items.map((item) => itemKey(item.node)), duration: morph.duration, samples }
        const remember = (elapsed: number, progress: number) => {
            const t = Math.min(Math.max(elapsed, 0), morph.duration)
            const previous = samples[samples.length - 1]
            if (previous && t <= previous.t) return
            samples.push({
                t,
                progress: Math.min(1, Math.max(0, progress)),
                poses: items.map((item) => ({ x: item.body.x, y: item.body.y, scale: item.scale })),
            })
        }
        remember(0, 0)

        // Record on a fixed simulation clock, independently of the browser's paint
        // cadence. Replaying variable rAF steps produced different return paths.
        const step = (now: number) => {
            if (generation !== pushGeneration || !root.isConnected) return
            const elapsed = Math.min(Math.max(0, now - start), morph.duration + SETTLE_TAIL)
            const targetStep = Math.floor(elapsed / PHYSICS_STEP)
            while (stepIndex < targetStep) {
                stepIndex += 1
                const time = stepIndex * PHYSICS_STEP
                const dt = PHYSICS_STEP / 1000
                const progress = morph.at(time)
                const frame = localFrame(openFrame(origin, progress), origin, lerp(1, settings.homeScale, progress))
                const ease = 1 - Math.exp(-SCALE_RATE * dt)
                for (const item of items) {
                    item.scale += (1 - item.scale) * ease
                    item.body.radius = item.edgeRadius * item.scale
                    item.body.ox = item.hoverX * item.scale
                    item.body.oy = item.hoverY * item.scale
                }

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
                remember(time, progress)
            }

            for (const item of items) {
                item.node.style.translate = `${item.body.x}px ${item.body.y}px`
            }
            fitRenderedEdges(root, items.map((item) => ({ node: item.node, scale: item.scale, radius: item.edgeRadius })))
            if (elapsed < morph.duration + SETTLE_TAIL) requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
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
    preparePushPulse(root, pressed, origin, settings, ios)(startTime)
}

export function pullPulse(
    root: HTMLElement,
    originId: string,
    origin: LaunchOrigin,
    settings: PulseSettings,
    ios: IosSettings,
) {
    stopPushPulse()
    const saved = recording
    if (!saved || saved.duration <= 0 || saved.samples.length < 2) return []
    const path = saved.samples.filter((sample, index, samples) => index === 0 || sample.progress > (samples[index - 1]?.progress ?? -1))
    const timing = pulseReturnTiming(settings, ios)
    const close = springSampler(ios.spring)
    const items = launchItems(root).flatMap((node) => {
        if (node.dataset.icon === originId) return []
        const index = saved.keys.indexOf(itemKey(node))
        const settlePose = index < 0 ? null : poseAt(path, index, 1 - close.at(timing.settleStart))
        if (index < 0 || !settlePose) return []
        return [{
            node,
            index,
            rest: layoutCenter(node, root),
            settlePose,
            circle: readCircle(node, 1),
            keyframes: [] as Keyframe[],
            scales: [] as number[],
        }]
    })
    const closeOrigin = { ...origin, size: origin.restSize }

    for (let sampleIndex = 0; sampleIndex <= RETURN_SAMPLES; sampleIndex++) {
        const time = (sampleIndex / RETURN_SAMPLES) * timing.duration
        const closeProgress = close.at(time)
        const openProgress = 1 - closeProgress
        const bodies: Body[] = []
        const scales: number[] = []

        for (const item of items) {
            let pose: Pose | null
            if (time < timing.settleStart) {
                pose = poseAt(path, item.index, openProgress)
            } else {
                const elapsed = time - timing.settleStart
                const releaseProgress = settleProgress(Math.min(1, elapsed / timing.settleDuration))
                const remainder = 1 - releaseProgress
                pose = {
                    x: item.settlePose.x * remainder,
                    y: item.settlePose.y * remainder,
                    scale: 1 + (item.settlePose.scale - 1) * remainder,
                }
            }
            const value = pose ?? item.settlePose
            // Hover geometry is unchanged while the return path is prepared.
            const circle = {
                ox: item.circle.ox * value.scale,
                oy: item.circle.oy * value.scale,
                radius: item.circle.radius * value.scale,
            }
            scales.push(value.scale)
            bodies.push({
                restX: item.rest.x,
                restY: item.rest.y,
                x: value.x,
                y: value.y,
                ox: circle.ox,
                oy: circle.oy,
                vx: 0,
                vy: 0,
                radius: circle.radius,
            })
        }

        const screenFrame = openFrame(closeOrigin, openProgress)
        const homeScale = lerp(1, settings.homeScale, openProgress)
        const frame = localFrame(screenFrame, origin, homeScale)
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

        for (let index = 0; index < items.length; index++) {
            const item = items[index]
            const body = bodies[index]
            const scale = scales[index]
            if (!item || !body || scale === undefined) continue
            item.keyframes.push({
                translate: `${body.x}px ${body.y}px`,
                offset: sampleIndex / RETURN_SAMPLES,
            })
            item.scales.push(scale)
        }
    }

    for (const item of items) item.node.style.translate = '0px 0px'
    const animations = items.map((item) =>
        item.node.animate(item.keyframes, { duration: timing.duration, easing: 'linear', fill: 'both' }),
    )
    const edgeClock = root.animate([{ opacity: 1 }, { opacity: 1 }], { duration: timing.duration })
    let active = true
    let handle = 0
    const paintEdges = () => {
        if (!active || !root.isConnected) return
        const current = typeof edgeClock.currentTime === 'number' ? edgeClock.currentTime : 0
        const position = Math.min(RETURN_SAMPLES, (current / timing.duration) * RETURN_SAMPLES)
        const from = Math.floor(position)
        const to = Math.min(RETURN_SAMPLES, from + 1)
        const progress = position - from
        fitRenderedEdges(
            root,
            items.map((item) => ({
                node: item.node,
                scale: lerp(item.scales[from] ?? 1, item.scales[to] ?? 1, progress),
                radius: item.circle.radius,
            })),
        )
        handle = requestAnimationFrame(paintEdges)
    }
    paintEdges()
    void edgeClock.finished.then(
        () => {
            active = false
            cancelAnimationFrame(handle)
            fitRenderedEdges(root, items.map((item) => ({ node: item.node, scale: 1, radius: item.circle.radius })))
            for (const item of items) item.node.style.removeProperty('--icon-press-duration')
        },
        () => {
            active = false
            cancelAnimationFrame(handle)
            for (const item of items) item.node.style.removeProperty('--icon-press-duration')
        },
    )
    return [...animations, edgeClock]
}
