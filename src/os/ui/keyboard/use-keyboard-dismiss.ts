import { useLayoutEffect, useRef, type PointerEvent, type MouseEvent, type RefObject } from 'react'
import { prefersReducedMotion } from '../../../lib/reduced-motion'

type Drag = { pointer: number; startX: number; startY: number; scale: number; y: number; time: number; velocity: number; claimed: boolean }

export type KeyboardKeyframe = { offset: number; progress: number }

export type KeyboardDismissHandlers = {
    onDismiss?: () => void
    onProgress?: (progress: number) => void
    onMotionStart?: (progress: number) => void
    onAnimate?: (keyframes: KeyboardKeyframe[], timing: KeyframeAnimationOptions) => void
    onRest?: () => void
}

const EASE_OUT_CUBIC = 'cubic-bezier(0.33, 1, 0.68, 1)'
const OVERSHOOT = 24

function offsetY(y: number) {
    return `translate3d(0, ${y}px, 0)`
}

export function useKeyboardDismiss(surface: RefObject<HTMLElement | null>, { onDismiss, onProgress, onMotionStart, onAnimate, onRest }: KeyboardDismissHandlers) {
    const drag = useRef<Drag | null>(null)
    const frame = useRef(0)
    const motion = useRef<Animation | null>(null)
    const swallowClick = useRef(false)
    const busy = useRef(false)
    const entering = useRef(false)
    const height = useRef(1)
    const pose = useRef(0)

    function progressOf(y: number) {
        return Math.min(1, y / height.current)
    }

    function paint(y: number) {
        const element = surface.current
        if (!element) return
        pose.current = y
        element.style.transform = offsetY(y)
        onProgress?.(progressOf(y))
    }

    function progressKeyframes(from: number, to: number): KeyboardKeyframe[] {
        const keyframes = [{ offset: 0, progress: progressOf(from) }]
        if (Math.min(from, to) < height.current && Math.max(from, to) > height.current) keyframes.push({ offset: (height.current - from) / (to - from), progress: 1 })
        keyframes.push({ offset: 1, progress: progressOf(to) })
        return keyframes
    }

    function interrupt() {
        const running = motion.current
        const element = surface.current
        if (!running || !element) return
        pose.current = new DOMMatrixReadOnly(getComputedStyle(element).transform).m42
        running.cancel()
        motion.current = null
        busy.current = false
        entering.current = false
    }

    function complete(commit: boolean, destination: number) {
        busy.current = false
        entering.current = false
        pose.current = destination
        if (commit) onDismiss?.()
        else onRest?.()
    }

    function settle(y: number, commit: boolean, velocity: number, opening = false) {
        const element = surface.current
        if (!element) return
        cancelAnimationFrame(frame.current)
        frame.current = 0
        motion.current?.cancel()
        busy.current = true
        entering.current = opening
        const destination = commit ? height.current + OVERSHOOT : 0
        const duration = prefersReducedMotion() ? 0 : Math.max(150, Math.min(320, Math.abs(destination - y) / Math.max(2, Math.abs(velocity))))
        if (!duration) {
            paint(destination)
            if (!commit) element.style.transform = ''
            complete(commit, destination)
            return
        }
        const timing: KeyframeAnimationOptions = { duration, easing: EASE_OUT_CUBIC, fill: 'forwards' }
        const running = element.animate([{ transform: offsetY(y) }, { transform: offsetY(destination) }], timing)
        motion.current = running
        onAnimate?.(progressKeyframes(y, destination), timing)
        running.onfinish = () => {
            if (motion.current !== running) return
            motion.current = null
            if (!commit) {
                element.style.transform = ''
                running.cancel()
            }
            complete(commit, destination)
        }
    }

    useLayoutEffect(() => {
        const element = surface.current
        if (!element || !onDismiss) return
        height.current = element.offsetHeight
        if (prefersReducedMotion()) {
            onMotionStart?.(0)
            settle(0, false, 0)
        } else {
            onMotionStart?.(1)
            settle(height.current + OVERSHOOT, false, 0, true)
        }
        return () => {
            cancelAnimationFrame(frame.current)
            motion.current?.cancel()
            motion.current = null
            drag.current = null
        }
        // A mounted keyboard enters once; text edits must not restart its motion.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    function onPointerDown(event: PointerEvent<HTMLElement>) {
        if (!onDismiss || busy.current && !entering.current || !event.isPrimary || event.button !== 0 || !surface.current) return
        if (event.target instanceof HTMLTextAreaElement) return
        swallowClick.current = false
        const element = surface.current
        // Read geometry only at the gesture boundary, before any frame writes.
        const bounds = element.getBoundingClientRect()
        const width = element.offsetWidth
        height.current = element.offsetHeight
        drag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, scale: bounds.width / width, y: 0, time: performance.now(), velocity: 0, claimed: false }
    }

    function onPointerMove(event: PointerEvent<HTMLElement>) {
        const gesture = drag.current
        if (!gesture || gesture.pointer !== event.pointerId || !surface.current) return
        const dx = Math.abs(event.clientX - gesture.startX) / gesture.scale
        let dy = (event.clientY - gesture.startY) / gesture.scale
        if (!gesture.claimed) {
            if (dx > 10 && dx > Math.abs(dy)) { drag.current = null; return }
            if (dy < 8 || dy < dx * 1.2) return
            gesture.claimed = true
            swallowClick.current = true
            if (entering.current) {
                interrupt()
                gesture.startY = event.clientY - pose.current * gesture.scale
                dy = pose.current
            }
            onMotionStart?.(progressOf(pose.current))
            paint(pose.current)
            event.currentTarget.setPointerCapture(event.pointerId)
        }
        event.preventDefault()
        const y = Math.max(0, Math.min(height.current, dy))
        const now = performance.now()
        gesture.velocity = (y - gesture.y) / Math.max(1, now - gesture.time)
        gesture.y = y
        gesture.time = now
        // Coalesce high-frequency mouse/touch events into one compositor update.
        if (!frame.current) frame.current = requestAnimationFrame(() => {
            frame.current = 0
            if (drag.current === gesture) paint(gesture.y)
        })
    }

    function finish(event: PointerEvent<HTMLElement>, cancelled = false) {
        const gesture = drag.current
        if (!gesture || gesture.pointer !== event.pointerId) return
        drag.current = null
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
        if (!gesture.claimed) return
        cancelAnimationFrame(frame.current)
        frame.current = 0
        paint(gesture.y)
        const velocity = performance.now() - gesture.time < 100 ? gesture.velocity : 0
        const commit = !cancelled && gesture.y + velocity * 150 > 100
        settle(gesture.y, commit, velocity)
    }

    function onClickCapture(event: MouseEvent<HTMLElement>) {
        if (!swallowClick.current && (!busy.current || entering.current)) return
        event.preventDefault()
        event.stopPropagation()
    }

    return {
        onPointerDown, onPointerMove,
        onPointerUp: (event: PointerEvent<HTMLElement>) => finish(event),
        onPointerCancel: (event: PointerEvent<HTMLElement>) => finish(event, true),
        onLostPointerCapture: (event: PointerEvent<HTMLElement>) => {
            // Touch keys have implicit capture. Transferring it to the footer
            // emits a bubbling loss from the key, which must not cancel our drag.
            if (event.target === event.currentTarget && !event.currentTarget.hasPointerCapture(event.pointerId)) finish(event, true)
        },
        onClickCapture,
    }
}
