import { useLayoutEffect, useRef, type RefObject } from 'react'
import { getCornerSettings, subscribeCornerSettings } from './corner-settings'
import { cornerShift, cornerThresholdEdge, cornerTuck } from './corner-flow'
import { createCanvasCornerFlow } from './canvas-corner-flow'
import './device-corner-insets.css'

type CornerInsetsOptions = {
    viewportRef: RefObject<HTMLDivElement | null>
    enabled: boolean
    revision: string
}

export type CornerMotion = {
    prepare: (contentOffset: number) => void
    paint: (contentOffset: number, progress: number) => void
    refresh: () => void
}
type ItemGeometry = { item: HTMLElement; centerX: number; top: number; bottom: number; content: HTMLElement; startEdge: number; contour: { x: number; y: number }[] }

/** Cache content coordinates at layout boundaries. Scrolling only paints the
 * bubbles intersecting the bottom curve, in the scroll event's own frame.
 */
export function useDeviceCornerInsets({ viewportRef, enabled, revision }: CornerInsetsOptions) {
    const controller = useRef<CornerMotion | null>(null)
    const defaultProgress = useRef(enabled ? 1 : 0)
    useLayoutEffect(() => { defaultProgress.current = enabled ? 1 : 0 }, [enabled])

    useLayoutEffect(() => {
        const viewport = viewportRef.current
        if (!viewport) return
        let frame = 0
        let height = 0
        let items: ItemGeometry[] = []
        let painted = new Map<HTMLElement, { translate: string; scale: string; origin: string }>()
        const pathCache = new WeakMap<SVGPathElement, { d: string; points: DOMPoint[] }>()
        let motion: { offset: number; progress: number } | null = null
        const canvasFlow = createCanvasCornerFlow(viewport)
        const root = viewport.parentElement
        const svgNS = 'http://www.w3.org/2000/svg'
        const overlay = document.createElementNS(svgNS, 'svg')
        overlay.classList.add('device-corner-guides')
        overlay.setAttribute('aria-hidden', 'true')
        root?.append(overlay)
        function drawGuides() {
            if (!viewport) return
            const { guides, radius, gap, maxShift } = getCornerSettings()
            overlay.style.display = guides ? '' : 'none'
            root?.toggleAttribute('data-corner-guides', guides)
            if (!guides) return
            const w = viewport.offsetWidth, h = viewport.offsetHeight
            overlay.setAttribute('viewBox', `0 0 ${w} ${h}`)
            overlay.replaceChildren()
            function shape(tag: string, attributes: Record<string, string | number>) {
                const node = document.createElementNS(svgNS, tag)
                for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value))
                overlay.append(node)
            }
            shape('rect', { x: 0, y: 0, width: w, height: h, rx: radius, stroke: '#00bcd4' })
            const inset = Math.min(gap, w / 2 - 1, h / 2 - 1)
            shape('rect', { x: inset, y: inset, width: w - 2 * inset, height: h - 2 * inset, rx: Math.max(0, radius - inset), stroke: '#00bcd4', 'stroke-dasharray': '5 4' })
            shape('path', { d: `M0 ${h - radius}H${w} M${w / 2} 0V${h}`, stroke: '#ff43b4', 'stroke-dasharray': '4 5' })
            shape('path', { d: `M${28 + maxShift} ${h - radius}V${h} M${w - 28 - maxShift} ${h - radius}V${h}`, stroke: '#ff9800' })
        }
        const selector = '[data-screen-edge]'

        function reset(item: HTMLElement) {
            item.style.transform = ''
            item.style.transformOrigin = ''
            item.style.willChange = ''
            const content = item.querySelector<HTMLElement>('.incoming-message-content')
            if (content) {
                content.style.transform = ''
                content.style.willChange = ''
            }
            item.style.removeProperty('--device-corner-origin')
        }

        function layoutPosition(element: HTMLElement) {
            let left = 0, top = 0
            for (let node: HTMLElement | null = element; node && node !== viewport; node = node.offsetParent as HTMLElement | null) {
                left += node.offsetLeft
                top += node.offsetTop
            }
            return { left, top }
        }

        function measure() {
            if (!viewport) return
            height = viewport.offsetHeight
            // Read the original geometry, without our translation or scale baked in.
            for (const item of painted.keys()) reset(item)
            painted.clear()
            items = Array.from(viewport.querySelectorAll<HTMLElement>(selector), item => {
                const position = layoutPosition(item)
                const side = item.dataset.screenEdge
                const contour: { x: number; y: number }[] = []
                const path = item.querySelector<SVGPathElement>('.bubble-surface > g > path')
                const svg = path?.ownerSVGElement
                const bubble = path?.closest<HTMLElement>('.message-bubble')
                if (path && svg && bubble) {
                    // Use HTML layout bounds and only the artwork's explicit
                    // SVG transforms. CTMs and SVG bounds differ in WebKit when
                    // the phone has scaled/transformed HTML ancestors.
                    const box = layoutPosition(bubble)
                    const artworkStyle = getComputedStyle(svg)
                    const left = box.left + parseFloat(artworkStyle.left)
                    const top = box.top + parseFloat(artworkStyle.top)
                    const transforms = (path.parentNode as SVGGElement).transform.baseVal
                    let matrix = new DOMMatrix()
                    for (let index = 0; index < transforms.numberOfItems; index++) {
                        matrix = matrix.multiply(transforms.getItem(index).matrix)
                    }
                    // Cache the actual artwork, including its rounded cap and tail.
                    const d = path.getAttribute('d') ?? ''
                    let cached = pathCache.get(path)
                    if (!cached || cached.d !== d) {
                        const length = path.getTotalLength()
                        cached = { d, points: Array.from({ length: 193 }, (_, index) => path.getPointAtLength(length * index / 192)) }
                        pathCache.set(path, cached)
                    }
                    for (const local of cached.points) {
                        const point = {
                            x: matrix.a * local.x + matrix.c * local.y + matrix.e,
                            y: matrix.b * local.x + matrix.d * local.y + matrix.f,
                        }
                        contour.push({
                            x: side === 'right' ? viewport.offsetWidth - left - point.x : left + point.x,
                            y: top + point.y,
                        })
                    }
                } else if (!item.querySelector('.message-bubble')) {
                    const surface = item.querySelector<HTMLElement>('.message-photo') ?? item
                    const box = layoutPosition(surface)
                    const width = surface.offsetWidth, height = surface.offsetHeight
                    const r = Math.min(parseFloat(getComputedStyle(surface).borderRadius) || 0, height / 2, width / 2)
                    for (let index = 0; index <= 32; index++) {
                        const y = height * index / 32
                        const depth = Math.min(y, height - y, r)
                        const rounding = r - Math.sqrt(Math.max(0, r * r - (r - depth) ** 2))
                        contour.push({ x: (side === 'right' ? viewport.offsetWidth - box.left - width : box.left) + rounding, y: box.top + y })
                    }
                }
                return {
                    contour,
                    item,
                    content: item.querySelector<HTMLElement>('.incoming-message-content') ?? item,
                    startEdge: cornerThresholdEdge(contour, getCornerSettings().radius, getCornerSettings().gap, 0),
                    centerX: viewport.offsetWidth / 2 - position.left,
                    top: position.top,
                    bottom: position.top + item.offsetHeight,
                }
            })
        }

        function paint(offset: number, progress: number) {
            if (!viewport) return
            const { radius, gap, maxShift, tuckDistance, drop, minScale } = getCornerSettings()
            const strength = Math.max(0, Math.min(1, progress))
            if (getCornerSettings().renderer === 'canvas' && canvasFlow.available && strength === 1 && offset === 0) {
                for (const item of painted.keys()) reset(item)
                painted.clear()
                if (canvasFlow.enable()) return
            } else canvasFlow.disable()
            // Drive curvature from the actual scroll position. Native timeline
            // animations can retain their initial inset in Safari.
            viewport.dataset.cornerDriver = 'javascript'
            const edge = viewport.scrollTop + height - offset
            const next: typeof painted = new Map()
            // Items are in vertical document order. Skip the entire older history.
            let lo = 0, hi = items.length
            while (lo < hi) {
                const mid = (lo + hi) >>> 1
                if (items[mid].bottom < edge - radius) lo = mid + 1
                else hi = mid
            }
            for (let i = lo; strength && i < items.length; i++) {
                const { item, content, centerX, top, contour, startEdge } = items[i]
                if (top > edge) break
                const requiredShift = cornerShift(contour, edge, radius, gap)
                const inset = Math.min(maxShift, requiredShift) * strength
                // Translation and scaling start together at the curve's onset;
                // scale remains linear in vertical scroll distance.
                const tuck = cornerTuck(edge, startEdge, tuckDistance) * strength
                if (!inset && !tuck) continue
                const x = item.dataset.screenEdge === 'right' ? -inset : inset
                const translate = `translate3d(${x.toFixed(2)}px, ${(drop * tuck).toFixed(2)}px, 0)`
                const scale = (1 - (1 - minScale) * tuck).toFixed(4)
                const origin = `${centerX.toFixed(2)}px`
                const previous = painted.get(item)
                next.set(item, { translate, scale, origin })
                // Standard transform properties avoid invalidating inherited custom
                // properties throughout the label, bubble, SVG, and filter subtree.
                if (previous?.translate !== translate) content.style.transform = translate
                if (previous?.scale !== scale) item.style.transform = `scale(${scale})`
                if (previous?.origin !== origin) {
                    item.style.transformOrigin = `${origin} 50%`
                    item.style.setProperty('--device-corner-origin', origin)
                }
                if (!previous) {
                    item.style.willChange = 'transform'
                    content.style.willChange = 'transform'
                }
            }
            for (const item of painted.keys()) {
                if (!next.has(item)) reset(item)
            }
            painted = next
        }

        function update() {
            frame = 0
            const offset = motion?.offset ?? 0
            const progress = motion?.progress ?? defaultProgress.current
            if (getCornerSettings().renderer === 'canvas' && canvasFlow.available && progress === 1 && offset === 0) {
                drawGuides()
                paint(offset, progress)
                canvasFlow.sync()
                return
            }
            measure()
            drawGuides()
            paint(offset, progress)
        }

        const api: CornerMotion = {
            refresh: update,
            prepare(offset) {
                measure()
                motion = { offset, progress: 0 }
            },
            paint(offset, progress) {
                motion = { offset, progress }
                paint(offset, progress)
            },
        }
        controller.current = api

        function onScroll() {
            paint(motion?.offset ?? 0, motion?.progress ?? defaultProgress.current)
        }
        function schedule() {
            if (!frame) frame = requestAnimationFrame(update)
        }

        function refreshSettings() {
            const offset = motion?.offset ?? 0
            const progress = motion?.progress ?? defaultProgress.current
            if (getCornerSettings().renderer === 'canvas' && canvasFlow.available && progress === 1 && offset === 0) {
                // Effect-only changes reuse the existing drawable and GPU texture.
                // Replacing the source during a slider drag invalidates its paint record.
                drawGuides()
                paint(offset, progress)
            } else update()
        }
        const unsubscribeSettings = subscribeCornerSettings(refreshSettings)
        update()
        viewport.addEventListener('scroll', onScroll, { passive: true })
        // Artwork mounts after its size observer reports; a row resize alone
        // doesn't catch that, so invalidate cached contours when paths appear/change.
        const artworkObserver = new MutationObserver(update)
        const content = viewport.firstElementChild
        if (content) artworkObserver.observe(content, { childList: true, subtree: true, attributes: true, attributeFilter: ['d', 'src'] })
        const observer = new ResizeObserver(schedule)
        observer.observe(viewport)
        if (viewport.firstElementChild) observer.observe(viewport.firstElementChild)
        return () => {
            cancelAnimationFrame(frame)
            viewport.removeAttribute('data-corner-driver')
            observer.disconnect()
            artworkObserver.disconnect()
            unsubscribeSettings()
            overlay.remove()
            canvasFlow.dispose()
            root?.removeAttribute('data-corner-guides')
            viewport.removeEventListener('scroll', onScroll)
            if (controller.current === api) controller.current = null
            for (const item of painted.keys()) reset(item)
        }
    }, [viewportRef, revision])

    return controller
}
