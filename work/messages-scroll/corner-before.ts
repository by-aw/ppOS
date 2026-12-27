import { useLayoutEffect, useRef, type RefObject } from 'react'
import { SCREEN_CORNER_RADIUS } from './dimensions'
import './device-corner-insets.css'

type CornerInsetsOptions = {
    viewportRef: RefObject<HTMLDivElement | null>
    enabled: boolean
    revision: string
    gap?: number
}

export type CornerMotion = {
    prepare: (contentOffset: number) => void
    paint: (contentOffset: number, progress: number) => void
}
type ItemGeometry = { item: HTMLElement; baseGap: number; bottom: number }

/** Opt individual items into the physical display's bottom corner clearance.
 * Motion uses cached geometry so the corner curve can follow a translated list
 * without measuring or laying out every bubble on each animation frame.
 */
export function useDeviceCornerInsets({ viewportRef, enabled, revision, gap = 20 }: CornerInsetsOptions) {
    const controller = useRef<CornerMotion | null>(null)

    useLayoutEffect(() => {
        const viewport = viewportRef.current
        if (!viewport) return
        let frame = 0
        let height = 0
        let items: ItemGeometry[] = []
        let motion: { offset: number; progress: number } | null = null
        const selector = '[data-screen-edge]'

        function measure(offset: number) {
            if (!viewport) return
            const bounds = viewport.getBoundingClientRect()
            height = viewport.offsetHeight
            const scale = bounds.height / height
            if (!scale) return
            items = Array.from(viewport.querySelectorAll<HTMLElement>(selector), item => {
                const rect = item.getBoundingClientRect()
                const previous = Number.parseFloat(item.style.getPropertyValue('--device-corner-inset')) || 0
                const side = item.dataset.screenEdge
                return {
                    item,
                    baseGap: (side === 'right' ? bounds.right - rect.right : rect.left - bounds.left) / scale - previous,
                    bottom: (rect.bottom - bounds.top) / scale - offset,
                }
            })
        }

        function paint(offset: number, progress: number) {
            const strength = Math.max(0, Math.min(1, progress))
            for (const { item, baseGap, bottom } of items) {
                const distance = Math.max(0, Math.min(SCREEN_CORNER_RADIUS, height - bottom - offset))
                const curve = SCREEN_CORNER_RADIUS - Math.sqrt(SCREEN_CORNER_RADIUS ** 2 - (SCREEN_CORNER_RADIUS - distance) ** 2)
                const inset = Math.max(0, curve + gap - baseGap) * strength
                item.style.setProperty('--device-corner-inset', `${inset.toFixed(2)}px`)
            }
        }

        function update() {
            frame = 0
            const offset = motion?.offset ?? 0
            measure(offset)
            paint(offset, motion?.progress ?? (enabled ? 1 : 0))
        }

        const api: CornerMotion = {
            prepare(offset) {
                measure(offset)
                motion = { offset, progress: 0 }
            },
            paint(offset, progress) {
                motion = { offset, progress }
                paint(offset, progress)
            },
        }
        controller.current = api

        function schedule() {
            if (!frame) frame = requestAnimationFrame(update)
        }

        update()
        viewport.addEventListener('scroll', schedule, { passive: true })
        const observer = new ResizeObserver(schedule)
        observer.observe(viewport)
        if (viewport.firstElementChild) observer.observe(viewport.firstElementChild)
        return () => {
            cancelAnimationFrame(frame)
            observer.disconnect()
            viewport.removeEventListener('scroll', schedule)
            if (controller.current === api) controller.current = null
            for (const item of viewport.querySelectorAll<HTMLElement>(selector)) item.style.removeProperty('--device-corner-inset')
        }
    }, [viewportRef, enabled, revision, gap])

    return controller
}
