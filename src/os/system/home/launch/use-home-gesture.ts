import { useCallback, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import { cardPose, shouldCommit, type CardPose } from './home-gesture'
import { applyGesture, handoffClose, parkHome, releaseGesture, restGesture, resumeGesture } from './home-gesture-motion'
import type { LaunchOrigin } from './motion-utils'
import { clearWindowFrame } from './window-motion'

const SLOP = 8
const VELOCITY_WINDOW = 90

interface Sample {
    t: number
    y: number
}

interface HomeGestureOptions {
    cardRef: RefObject<HTMLElement | null>
    homeRef: RefObject<HTMLElement | null>
    enabled: boolean
    origin: LaunchOrigin | null
    onCommit: () => void
    onTap: () => void
    settled: boolean
    onClaim: () => void
}

function claimLayer(card: HTMLElement) {
    const layer = card.parentElement
    if (!layer) return
    const nodes = [layer, ...layer.querySelectorAll<HTMLElement>('*')]
    for (const node of nodes) {
        for (const animation of node.getAnimations()) animation.cancel()
    }
    clearWindowFrame(layer)
}

function viewportScale(card: HTMLElement) {
    const frame = card.parentElement
    if (!frame) return 1
    const width = frame.getBoundingClientRect().width
    return width > 0 ? frame.offsetWidth / width : 1
}

function velocityUp(samples: readonly Sample[]) {
    const last = samples[samples.length - 1]
    if (!last) return 0
    let first = samples[0]
    for (const sample of samples) {
        if (last.t - sample.t <= VELOCITY_WINDOW) {
            first = sample
            break
        }
    }
    if (!first || last.t === first.t) return 0
    return -((last.y - first.y) / (last.t - first.t)) * 1000
}

export function useHomeGesture({ cardRef, homeRef, enabled, origin, onCommit, onTap, settled, onClaim }: HomeGestureOptions) {
    const [pressed, setPressed] = useState(false)
    const enabledRef = useRef(enabled)
    const originRef = useRef(origin)
    const onCommitRef = useRef(onCommit)
    const onTapRef = useRef(onTap)
    const settledRef = useRef(settled)
    const onClaimRef = useRef(onClaim)
    const flightRef = useRef(0)
    enabledRef.current = enabled
    originRef.current = origin
    onCommitRef.current = onCommit
    onTapRef.current = onTap
    settledRef.current = settled
    onClaimRef.current = onClaim

    const onPointerDown = useCallback(
        (event: ReactPointerEvent<HTMLElement>) => {
            if (!enabledRef.current || event.button !== 0) return
            const card = cardRef.current
            const home = homeRef.current
            if (!card || !home) return

            event.currentTarget.setPointerCapture(event.pointerId)
            event.preventDefault()
            setPressed(true)
            flightRef.current += 1

            const originX = event.clientX
            const originY = event.clientY
            const resumed = resumeGesture(card, home)
            const samples: Sample[] = [{ t: performance.now(), y: 0 }]
            let armed = resumed.armed
            const reduced = prefersReducedMotion()
            const pointerId = event.pointerId
            const controller = new AbortController()
            const listen = { signal: controller.signal }

            const claim = () => {
                if (settledRef.current) return
                claimLayer(card)
                settledRef.current = true
                onClaimRef.current()
            }

            const finger = (ev: PointerEvent) => {
                const scale = viewportScale(card)
                return {
                    x: (ev.clientX - originX) * scale,
                    y: (ev.clientY - originY) * scale,
                }
            }

            const release = (pose: CardPose, velocity: number, commit: boolean) => {
                if (commit) {
                    flightRef.current += 1
                    handoffClose(card, home, pose, velocity)
                    onCommitRef.current()
                    return
                }
                const token = ++flightRef.current
                releaseGesture(card, home, pose, cardPose(0, 0), velocity, () => {
                    if (token !== flightRef.current) return
                    restGesture(card, home)
                })
            }

            window.addEventListener(
                'pointermove',
                (ev) => {
                    if (ev.pointerId !== pointerId || reduced || !card.isConnected) return
                    const point = finger(ev)
                    if (!armed && Math.hypot(point.x, point.y) < SLOP) return
                    if (!armed) {
                        armed = true
                        claim()
                        parkHome(home, originRef.current)
                        samples.length = 0
                    }
                    const dragged = finger(ev)
                    samples.push({ t: performance.now(), y: dragged.y })
                    const latest = samples[samples.length - 1]
                    while (samples.length > 2 && latest && latest.t - (samples[0]?.t ?? latest.t) > VELOCITY_WINDOW) samples.shift()
                    applyGesture(card, cardPose(dragged.x + resumed.dx, dragged.y + resumed.dy))
                },
                listen,
            )

            window.addEventListener(
                'pointerup',
                (ev) => {
                    if (ev.pointerId !== pointerId) return
                    controller.abort()
                    setPressed(false)
                    if (reduced || !armed) {
                        claim()
                        onTapRef.current()
                        return
                    }
                    const point = finger(ev)
                    samples.push({ t: performance.now(), y: point.y })
                    const dy = point.y + resumed.dy
                    const velocity = velocityUp(samples)
                    release(cardPose(point.x + resumed.dx, dy), velocity, shouldCommit(dy, velocity))
                },
                listen,
            )

            window.addEventListener(
                'pointercancel',
                (ev) => {
                    if (ev.pointerId !== pointerId) return
                    controller.abort()
                    setPressed(false)
                    if (reduced || !armed) return
                    const point = finger(ev)
                    release(cardPose(point.x + resumed.dx, point.y + resumed.dy), 0, false)
                },
                listen,
            )
        },
        [cardRef, homeRef],
    )

    const onKeyDown = useCallback((event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        if (!enabledRef.current) return
        onTapRef.current()
    }, [])

    return { pressed, onPointerDown, onKeyDown }
}
