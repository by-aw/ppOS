import { useCallback, useEffect, useRef, type PointerEvent } from 'react'
import { cn } from '../../../lib/cn'
import { prefersReducedMotion } from '../../../lib/reduced-motion'
import AppIcon, { type MotionPainter } from '../../icons/app-icon'
import type { AppIconId } from '../../icons/types'
import { HOME_GRID } from './home-layout'
import { HoverMotion } from './hover-motion'
import { REST_ICON_MOTION, layoutCenter, layoutMotion, type IconPlace } from './icon-motion'

const MOUSE_POINTER = 'mouse'

type HomeGridProps = {
    onOpen: (id: AppIconId) => void
}

export default function HomeGrid({ onOpen }: HomeGridProps) {
    const gridRef = useRef<HTMLDivElement>(null)
    const placesRef = useRef<IconPlace[] | null>(null)
    const cursorRef = useRef<{ x: number; y: number } | null>(null)
    const frameRef = useRef<number | null>(null)
    const dirtyRef = useRef(false)
    const animationRef = useRef<HoverMotion | null>(null)
    if (!animationRef.current) animationRef.current = new HoverMotion()
    const painters = useRef(new Map<AppIconId, MotionPainter>())
    const registerMotion = useCallback((id: AppIconId, paint: MotionPainter | null) => {
        if (paint) painters.current.set(id, paint)
        else painters.current.delete(id)
    }, [])

    useEffect(() => {
        const invalidate = () => {
            placesRef.current = null
            if (cursorRef.current) schedule()
        }
        const observer = new ResizeObserver(invalidate)
        if (gridRef.current) observer.observe(gridRef.current)
        window.addEventListener('resize', invalidate)
        return () => {
            observer.disconnect()
            window.removeEventListener('resize', invalidate)
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
        }
    }, [])

    function update(now: number) {
        frameRef.current = null
        const grid = gridRef.current
        if (!grid) return
        const animation = animationRef.current!
        if (dirtyRef.current) {
            dirtyRef.current = false
            // Fixed layout coordinates cannot feed hover transforms back into hit geometry.
            const places = placesRef.current ??= [...grid.querySelectorAll<HTMLElement>('[data-icon]')].flatMap((node) => {
                const id = node.dataset.icon
                return id ? [{ id, ...layoutCenter(node) }] : []
            })
            const bounds = grid.getBoundingClientRect()
            const cursor = cursorRef.current
            if (!bounds.width || !bounds.height) return
            const local = cursor ? {
                x: (cursor.x - bounds.left) * grid.offsetWidth / bounds.width,
                y: (cursor.y - bounds.top) * grid.offsetHeight / bounds.height,
            } : null
            animation.retarget(layoutMotion(places, local).motions, now)
        }
        const next = animation.sample(now, prefersReducedMotion())
        for (const [id, paint] of painters.current) {
            paint(next.motions[id] ?? REST_ICON_MOTION)
        }
        if (next.active) frameRef.current = requestAnimationFrame(update)
    }

    function schedule() {
        dirtyRef.current = true
        if (frameRef.current === null) frameRef.current = requestAnimationFrame(update)
    }

    function track(event: PointerEvent<HTMLDivElement>) {
        if (event.pointerType !== MOUSE_POINTER) return
        cursorRef.current = { x: event.clientX, y: event.clientY }
        schedule()
    }

    function leave() {
        cursorRef.current = null
        placesRef.current = null
        schedule()
    }

    return (
        <div ref={gridRef} className='icon-grid-motion relative flex flex-col h-full gap-1.5' onPointerMove={track} onPointerLeave={leave}>
            {HOME_GRID.map((row, rowIndex) => (
                <div key={rowIndex} className={cn('flex items-center gap-2.25 h-max', rowIndex % 2 === 0 ? 'px-5.5' : 'px-[88px]')}>
                    {row.map((id) => (
                        <AppIcon
                            key={id}
                            id={id}
                            className='size-[130px]'
                            registerMotion={registerMotion}
                            onOpen={onOpen}
                        />
                    ))}
                </div>
            ))}
        </div>
    )
}
