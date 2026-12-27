import { useImperativeHandle, useLayoutEffect, useRef, type PointerEvent, type ReactNode, type Ref } from 'react'
import { prefersReducedMotion } from '../../../lib/reduced-motion'
import './screen-stack.css'

export type ScreenStackHandle = { back: () => void }
type ScreenStackProps = {
    ref?: Ref<ScreenStackHandle>
    routeKey: string | null
    root: ReactNode
    detail: ReactNode
    onBack: () => void
    enabled?: boolean
}
type Drag = { pointer: number; startX: number; startY: number; scale: number; width: number; x: number; time: number; velocity: number; claimed: boolean }

/** Shared navigation surface: the current screen slides over its live predecessor. */
export default function ScreenStack({ ref, routeKey, root, detail, onBack, enabled = true }: ScreenStackProps) {
    const host = useRef<HTMLDivElement>(null)
    const previous = useRef<HTMLDivElement>(null)
    const current = useRef<HTMLDivElement>(null)
    const shade = useRef<HTMLDivElement>(null)
    const drag = useRef<Drag | null>(null)
    const animations = useRef<Animation[]>([])
    const generation = useRef(0)
    const busy = useRef(false)
    const active = routeKey !== null

    function pose(x: number, width: number) {
        const progress = Math.max(0, Math.min(1, x / width))
        if (current.current) current.current.style.transform = `translate3d(${x}px, 0, 0)`
        if (previous.current) previous.current.style.transform = `translate3d(${-width * .28 * (1 - progress)}px, 0, 0)`
        if (shade.current) shade.current.style.opacity = String(.14 * (1 - progress))
    }

    function stop() {
        generation.current++
        for (const animation of animations.current) animation.cancel()
        animations.current = []
    }

    async function settle(from: number, to: number, width: number, commit: boolean, velocity = 0) {
        stop()
        const token = generation.current
        busy.current = true
        pose(to, width)
        const duration = prefersReducedMotion() ? 0 : Math.max(160, Math.min(360, Math.abs(to - from) / Math.max(1.8, Math.abs(velocity))))
        const timing: KeyframeAnimationOptions = { duration, easing: 'cubic-bezier(.22, 1, .36, 1)' }
        const running = [
            current.current?.animate([{ transform: `translate3d(${from}px, 0, 0)` }, { transform: `translate3d(${to}px, 0, 0)` }], timing),
            previous.current?.animate([{ transform: `translate3d(${-width * .28 * (1 - from / width)}px, 0, 0)` }, { transform: `translate3d(${-width * .28 * (1 - to / width)}px, 0, 0)` }], timing),
            shade.current?.animate([{ opacity: .14 * (1 - from / width) }, { opacity: .14 * (1 - to / width) }], timing),
        ].filter((animation): animation is Animation => !!animation)
        animations.current = running
        await Promise.all(running.map(animation => animation.finished.catch(() => {})))
        if (token !== generation.current) return
        animations.current = []
        busy.current = false
        if (commit) onBack()
    }

    function back() {
        if (!active || !enabled || busy.current || drag.current || !host.current) return
        void settle(0, host.current.offsetWidth, host.current.offsetWidth, true)
    }

    useImperativeHandle(ref, () => ({ back }))

    useLayoutEffect(() => {
        drag.current = null
        busy.current = false
        const width = host.current?.offsetWidth ?? 0
        if (active && width) {
            if (prefersReducedMotion()) pose(0, width)
            else void settle(width, 0, width, false)
        } else {
            stop()
            busy.current = false
            if (previous.current) previous.current.style.transform = ''
            if (shade.current) shade.current.style.opacity = '0'
        }
        return () => { stop(); drag.current = null }
        // Route changes own entry/cleanup; ordinary app state updates don't replay it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [routeKey])

    function pointerDown(event: PointerEvent<HTMLDivElement>) {
        if (!enabled || busy.current || !event.isPrimary || event.button !== 0 || !host.current) return
        const bounds = host.current.getBoundingClientRect()
        drag.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, scale: bounds.width / host.current.offsetWidth, width: host.current.offsetWidth, x: 0, time: performance.now(), velocity: 0, claimed: false }
    }

    function pointerMove(event: PointerEvent<HTMLDivElement>) {
        const gesture = drag.current
        if (!gesture || gesture.pointer !== event.pointerId) return
        const dx = (event.clientX - gesture.startX) / gesture.scale
        const dy = Math.abs(event.clientY - gesture.startY) / gesture.scale
        if (!gesture.claimed) {
            if (dy > 8 && dy > Math.abs(dx)) { drag.current = null; return }
            if (dx < 8 || dx < dy * 1.2) return
            gesture.claimed = true
            event.currentTarget.setPointerCapture(event.pointerId)
        }
        event.preventDefault()
        const x = Math.max(0, Math.min(gesture.width, dx))
        const now = performance.now()
        gesture.velocity = (x - gesture.x) / Math.max(1, now - gesture.time)
        gesture.x = x
        gesture.time = now
        pose(x, gesture.width)
    }

    function finish(event: PointerEvent<HTMLDivElement>, cancelled = false) {
        const gesture = drag.current
        if (!gesture || gesture.pointer !== event.pointerId) return
        drag.current = null
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
        if (!gesture.claimed) return
        const velocity = performance.now() - gesture.time < 100 ? gesture.velocity : 0
        const commit = !cancelled && gesture.x > 12 && gesture.x + velocity * 160 > gesture.width * .5
        void settle(gesture.x, commit ? gesture.width : 0, gesture.width, commit, velocity)
    }

    return <div ref={host} className='screen-stack' data-active={active}>
        <div ref={previous} className='screen-stack-root' inert={active} aria-hidden={active || undefined}>
            {root}
            <div ref={shade} className='screen-stack-shade' />
        </div>
        {active && <div ref={current} className='screen-stack-detail'>
            {detail}
            {enabled && <div className='screen-stack-edge' aria-hidden onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={event => finish(event)} onPointerCancel={event => finish(event, true)} onLostPointerCapture={event => finish(event, true)} />}
        </div>}
    </div>
}
