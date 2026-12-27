import { getCornerSettings } from './corner-settings'
import { createEdgeGPU } from './canvas-edge-gpu'
import { displayEdgeInset, warpEdgeY, bottomMorphProgress } from './canvas-edge-warp'

type DrawableCanvas = HTMLCanvasElement & { requestPaint(): void }
type DrawableContext = CanvasRenderingContext2D & {
    drawElementImage(element: HTMLElement, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number, options: { preserveElementGeometry: boolean }): void
}
export function supportsHtmlCanvas() {
    return typeof CanvasRenderingContext2D !== 'undefined'
        && 'drawElementImage' in CanvasRenderingContext2D.prototype
        && 'requestPaint' in HTMLCanvasElement.prototype
}

let status = supportsHtmlCanvas() ? 'Available' : 'Unavailable — using DOM'
const listeners = new Set<() => void>()
export function getCanvasFlowStatus() { return status }
export function subscribeCanvasFlowStatus(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
}
function report(next: string) {
    if (status === next) return
    status = next
    for (const listener of listeners) listener()
}

let snapshotId = 0
export function createCanvasCornerFlow(viewport: HTMLElement) {
    const supported = supportsHtmlCanvas()
    let active = false, failed = false, pending = false, attempts = 0
    let width = 0, height = 0, ratio = 1
    let dirty = true
    let source: HTMLElement | null = null
    function newCanvas() {
        const element = document.createElement('canvas') as DrawableCanvas
        element.className = 'messages-edge-canvas'
        element.setAttribute('aria-hidden', 'true')
        element.style.display = 'none'
        if ('content' in HTMLCanvasElement.prototype) element.setAttribute('content', 'drawable')
        else element.setAttribute('layoutsubtree', '')
        return element
    }
    let canvas = newCanvas()
    let gpu: ReturnType<typeof createEdgeGPU> = null
    try { gpu = supported ? createEdgeGPU(canvas) : null }
    catch (error) {
        // A canvas already bound to WebGL cannot acquire a 2D context.
        canvas = newCanvas()
        console.warn('GPU edge renderer unavailable; using cached 2D:', error)
    }
    const context = supported && !gpu ? canvas.getContext('2d') as DrawableContext | null : null
    const cache = document.createElement('canvas')
    const cacheContext = context ? cache.getContext('2d') : null
    if (supported && (context || gpu)) viewport.parentElement?.append(canvas)

    function request() {
        if (!active || pending || failed) return
        pending = true
        canvas.requestPaint()
    }
    function resize() {
        width = viewport.clientWidth
        height = viewport.clientHeight
        const bounds = viewport.getBoundingClientRect()
        // Match displayed pixels rather than rendering a scaled-down device at 3x.
        ratio = Math.max(1, Math.min(2, (window.devicePixelRatio || 1) * bounds.width / width))
        const w = Math.round(width * ratio), h = Math.round(height * ratio)
        if (canvas.width !== w) canvas.width = w
        if (canvas.height !== h) canvas.height = h
    }
    function sync() {
        if (!active) return
        const original = viewport.firstElementChild
        if (!(original instanceof HTMLElement)) return
        source = original.cloneNode(true) as HTMLElement
        source.setAttribute('drawable', '')
        source.setAttribute('aria-hidden', 'true')
        source.inert = true
        // URL references in cloned SVG artwork must resolve to this snapshot.
        const prefix = `edge-${++snapshotId}-`
        const ids = new Map<string, string>()
        for (const node of source.querySelectorAll('[id]')) {
            ids.set(node.id, prefix + node.id)
            node.id = prefix + node.id
        }
        for (const node of source.querySelectorAll('*')) {
            for (const attr of [...node.attributes]) {
                const value = attr.value.replace(/url\(#([^)]*)\)/g, (match, id: string) => ids.has(id) ? `url(#${ids.get(id)})` : match)
                if (value !== attr.value) node.setAttribute(attr.name, value)
            }
        }
        for (const node of source.querySelectorAll<HTMLElement>('[data-screen-edge], .incoming-message-content')) {
            node.style.transform = ''
            node.style.scale = ''
            node.style.translate = ''
            node.style.willChange = ''
        }
        source.style.transform = ''
        // Rasterize against the actual chat backdrop so filtered bubble edges
        // cannot pick up transparent white RGB during texture interpolation.
        source.style.background = getComputedStyle(viewport).getPropertyValue('--app-canvas').trim() || '#f4f4f5'
        canvas.replaceChildren(source)
        resize()
        attempts = 0
        dirty = true
        request()
    }
    function disable() {
        if (!active) return
        active = false
        pending = false
        canvas.style.display = 'none'
        viewport.removeAttribute('data-canvas-ready')
        canvas.replaceChildren()
        source = null
        if (!failed) report('Available')
    }
    function paint(event: Event) {
        pending = false
        if (!active || (!context && !gpu) || !source || !width || !height) return
        const { canvasStrength, canvasCompression, canvasQuality, radius: configuredRadius } = getCornerSettings()
        const scroll = viewport.scrollTop
        const bottomMorph = bottomMorphProgress(viewport.scrollHeight - viewport.clientHeight - scroll)
        const radius = Math.min(configuredRadius, width / 2, height / 2)
        try {
            if (gpu) {
                const changed = (event as Event & { changedElements?: Element[] }).changedElements
                if (dirty || changed?.includes(source)) {
                    gpu.upload(source, ratio)
                    dirty = false
                }
                gpu.draw(width, height, radius, canvasStrength, canvasCompression, canvasQuality, scroll, bottomMorph)
            } else if (context && cacheContext) {
                // Compatibility path: snapshot HTML once, then warp cached pixels.
                context.setTransform(ratio, 0, 0, ratio, 0, 0)
                context.clearRect(0, 0, width, height)
                context.drawElementImage(source, 0, scroll, width, height, 0, 0, width, height, { preserveElementGeometry: true })
                if (cache.width !== canvas.width) cache.width = canvas.width
                if (cache.height !== canvas.height) cache.height = canvas.height
                cacheContext.clearRect(0, 0, cache.width, cache.height)
                cacheContext.drawImage(canvas, 0, 0)
                context.clearRect(0, 0, width, height)
                context.save()
                context.beginPath()
                context.roundRect(0, 0, width, height, radius)
                context.clip()
                try {
                    function strip(y: number, size: number) {
                        const end = Math.min(height, y + size)
                        const strength = canvasStrength * (y > height / 2 ? bottomMorph : 1)
                        const top = warpEdgeY(y, height, radius, canvasCompression * strength)
                        const bottom = warpEdgeY(end, height, radius, canvasCompression * strength)
                        const inset = displayEdgeInset((top + bottom) / 2, height, radius) * strength
                        context!.drawImage(cache, 0, y * ratio, canvas.width, (end - y) * ratio, inset, top, width - inset * 2, bottom - top)
                    }
                    // The center is one draw call; only the curved ends need subdivision.
                    strip(radius, height - radius * 2)
                    for (let y = 0; y < radius; y += canvasQuality) strip(y, Math.min(canvasQuality, radius - y))
                    for (let y = height - radius; y < height; y += canvasQuality) strip(y, Math.min(canvasQuality, height - y))
                } finally { context.restore() }
            }
            viewport.setAttribute('data-canvas-ready', '')
            viewport.dataset.cornerDriver = 'html-in-canvas'
            report(gpu ? 'Active — GPU / cached texture' : 'Active — cached 2D')
        } catch (error) {
            // A newly attached drawable may need one more paint to record its subtree.
            if (++attempts < 3) request()
            else {
                failed = true
                disable()
                report('Paint failed — using DOM')
                console.warn('Canvas corner experiment could not paint:', error)
                viewport.dispatchEvent(new Event('scroll'))
            }
        }
    }
    canvas.addEventListener('paint', paint)
    return {
        get available() { return supported && !!(context || gpu) && !failed },
        enable() {
            if (!supported || (!context && !gpu) || failed) return false
            if (!active) {
                active = true
                canvas.style.display = 'block'
                sync()
            } else request()
            return true
        },
        sync,
        disable,
        dispose() {
            disable()
            canvas.removeEventListener('paint', paint)
            canvas.remove()
            gpu?.dispose()
            if (supported) report('Available')
        },
    }
}
