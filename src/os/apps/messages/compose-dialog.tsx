import { generatePath } from '@lisse/core'
import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { SCREEN_CORNER_RADIUS } from '../../system/device/dimensions'
import { prefersReducedMotion } from '../../../lib/reduced-motion'
import type { ComposePencilMotion } from './compose-button'
import { COMPOSE_PENCIL_HEADROOM, composePencilOrbitPose } from './compose-pencil-3d'

type Props = {
    source: HTMLButtonElement | null
    pencilMotion: ComposePencilMotion | null
    closing: boolean
    onDismiss: () => void
    onClosed: () => void
    children: ReactNode
}

// Safari can misreport a filtered SVG child's viewport bounds. Anchor the
// paper to its HTML button and read only the SVG's authored local geometry.
function measurePaper(source: HTMLButtonElement | null) {
    const art = source?.querySelector<SVGSVGElement>('.compose-art')
    const rect = art?.querySelector('rect')
    if (!source || !art || !rect) return null
    const bounds = source.getBoundingClientRect()
    const scaleX = bounds.width / source.offsetWidth
    const scaleY = bounds.height / source.offsetHeight
    const style = getComputedStyle(art)
    return {
        left: bounds.left + (parseFloat(style.left) + rect.x.baseVal.value) * scaleX,
        top: bounds.top + (parseFloat(style.top) + rect.y.baseVal.value) * scaleY,
        width: rect.width.baseVal.value * scaleX,
        height: rect.height.baseVal.value * scaleY,
    }
}

// Measure in app coordinates so the morph also works inside a scaled device.
export default function ComposeDialog({ source, pencilMotion, closing, onDismiss, onClosed, children }: Props) {
    const backdrop = useRef<HTMLDivElement>(null)
    const dialog = useRef<HTMLElement>(null)
    const surface = useRef<HTMLDivElement>(null)
    const surfaceShape = useRef<SVGPathElement>(null)
    const surfaceFrame = useRef(0)
    const paintSurface = useRef<() => void>(() => {})
    const content = useRef<HTMLDivElement>(null)
    const orbitCanvas = useRef<HTMLCanvasElement>(null)
    const orbitFrame = useRef(0)
    const shadowClip = useRef<HTMLDivElement>(null)
    const shadowSvg = useRef<SVGSVGElement>(null)
    const shadowMark = useRef<SVGGElement>(null)
    const animations = useRef<Animation[]>([])
    const exitMotion = useRef<{ seek: (time: number) => void; settle: (dismiss: boolean) => void } | null>(null)
    const startExit = useRef<(interactive?: boolean) => void>(() => {})
    const drag = useRef<{ pointer: number; x: number; y: number; scale: number; distance: number; lastY: number; time: number; velocity: number; progress: number; claimed: boolean } | null>(null)
    const suppressClick = useRef(false)
    const origin = useRef<Keyframe | null>(null)
    const onClosedRef = useRef(onClosed)
    useLayoutEffect(() => { onClosedRef.current = onClosed }, [onClosed])

    useLayoutEffect(() => {
        const host = backdrop.current!
        const panel = dialog.current!
        const glass = surface.current!
        const body = content.current!
        const paper = source?.querySelector<SVGSVGElement>('.compose-art')
        const pencil = source?.querySelector<HTMLCanvasElement>('.compose-volume')
        const rect = measurePaper(source)
        const target = panel.getBoundingClientRect()
        const scaleX = target.width / panel.offsetWidth
        const scaleY = target.height / panel.offsetHeight
        const reduced = prefersReducedMotion()
        origin.current = rect ? {
            width: `${rect.width / scaleX}px`, height: `${rect.height / scaleY}px`,
            transform: `translate(${(rect.left - target.left) / scaleX}px, ${(rect.top - target.top) / scaleY}px)`,
            borderRadius: '26px', fill: '#fff',
        } : null
        const inset = 25
        const restingRadius = SCREEN_CORNER_RADIUS - inset
        // Preserve the device's tangent length after insetting its smoothed corner.
        const smoothing = .6 * SCREEN_CORNER_RADIUS / restingRadius
        const paint = (pose?: { width: number; height: number; topRadius: number; radius: number }) => {
            const style = pose ? null : getComputedStyle(glass)
            const topRadius = pose?.topRadius ?? parseFloat(style!.borderTopLeftRadius)
            const radius = pose?.radius ?? parseFloat(style!.borderBottomLeftRadius)
            const progress = Math.max(0, Math.min(1, (radius - 26) / (restingRadius - 26)))
            const bottom = { radius, smoothing: smoothing * progress }
            // Circular top corners share their center with the circular close control.
            // Remove lisse's redundant left-edge waypoint for mixed corner sizes;
            // otherwise the stroked outline retraces into the bottom-left curve.
            const path = generatePath(pose?.width ?? parseFloat(style!.width), pose?.height ?? parseFloat(style!.height), {
                topLeft: { radius: topRadius, smoothing: 0 },
                topRight: { radius: topRadius, smoothing: 0 },
                bottomLeft: bottom,
                bottomRight: bottom,
            }).replace(/L 0 [-\d.]+ L 0 ([-\d.]+)/g, 'L 0 $1')
            surfaceShape.current!.setAttribute('d', path)
            glass.querySelector<HTMLElement>('.compose-paper-grain')!.style.clipPath = `path("${path}")`
        }
        paintSurface.current = paint
        if (pencilMotion && orbitCanvas.current) {
            const canvas = orbitCanvas.current
            canvas.width = pencilMotion.canvas.width
            canvas.height = pencilMotion.canvas.height
        }
        const play = (element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
            const animation = element.animate(frames, options)
            animations.current.push(animation)
            return animation
        }
        if (!reduced && origin.current) {
            if (paper) paper.style.visibility = 'hidden'
            const from = {
                x: (rect!.left - target.left) / scaleX,
                y: (rect!.top - target.top) / scaleY,
                width: rect!.width / scaleX, height: rect!.height / scaleY,
                topRadius: 26, radius: 26,
            }
            const panelStyle = getComputedStyle(panel)
            const to = { x: 0, y: 0, width: panel.offsetWidth, height: panel.offsetHeight,
                topRadius: parseFloat(panelStyle.borderTopLeftRadius), radius: restingRadius }
            const peak = { ...to, x: -3, y: -4, width: to.width * 1.01, height: to.height * 1.006 }
            const mix = (a: typeof from, b: typeof from, t: number) => ({
                x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
                width: a.width + (b.width - a.width) * t, height: a.height + (b.height - a.height) * t,
                topRadius: a.topRadius + (b.topRadius - a.topRadius) * t,
                radius: a.radius + (b.radius - a.radius) * t,
            })
            const draw = (pose: typeof from, progress: number) => {
                // One frame owns layout and SVG geometry. Safari must not sample
                // an animated box independently of the outline it contains.
                Object.assign(glass.style, {
                    left: `${pose.x}px`, top: `${pose.y}px`,
                    width: `${pose.width}px`, height: `${pose.height}px`, transform: 'none',
                    borderRadius: `${pose.topRadius}px ${pose.topRadius}px ${pose.radius}px ${pose.radius}px`,
                    fill: `rgb(${255 - 11 * progress}, ${255 - 11 * progress}, ${255 - 10 * progress})`,
                })
                paint(pose)
            }
            const started = performance.now()
            draw(from, 0)
            const follow = (now: number) => {
                const time = Math.min(1, (now - started) / 370)
                if (time < .78) {
                    const progress = 1 - (1 - time / .78) ** 3
                    draw(mix(from, peak, progress), progress)
                } else {
                    const progress = (time - .78) / .22
                    draw(mix(peak, to, progress * progress * (3 - 2 * progress)), 1)
                }
                if (time < 1) surfaceFrame.current = requestAnimationFrame(follow)
                else {
                    for (const property of ['left', 'top', 'width', 'height', 'transform', 'border-radius', 'fill']) glass.style.removeProperty(property)
                    paint()
                }
            }
            surfaceFrame.current = requestAnimationFrame(follow)
            play(body, [{ opacity: 0, transform: 'translateY(18px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }], { duration: 180, delay: 140, easing: 'ease-out', fill: 'both' })
            play(glass.querySelector('.compose-paper-grain')!, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: 'both' })
            if (pencil) play(pencil, [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(-38px) scale(.86)' }], { duration: 100, easing: 'ease-in', fill: 'both' })
        }
        paint()
        play(host, [{ backdropFilter: 'blur(0px)', backgroundColor: 'rgb(0 0 0 / 0)' }, { backdropFilter: 'blur(12px)', backgroundColor: 'rgb(0 0 0 / .12)' }], { duration: reduced ? 0 : 220, fill: 'both' })
        return () => {
            cancelAnimationFrame(surfaceFrame.current)
            cancelAnimationFrame(orbitFrame.current)
            animations.current.forEach(animation => animation.cancel())
            animations.current = []
            if (paper) paper.style.visibility = ''
            paper?.querySelectorAll<SVGElement>('.compose-reflection').forEach(reflection => { reflection.style.opacity = '' })
            if (pencil) pencil.style.visibility = ''
            pencilMotion?.restore()
        }
    }, [source, pencilMotion])

    useLayoutEffect(() => {
        startExit.current = (interactive = false) => {
            if (exitMotion.current) return
            if (prefersReducedMotion() || !origin.current) { onClosedRef.current(); return }
            const glass = surface.current!
            cancelAnimationFrame(surfaceFrame.current)
            // Capture the current pose before cancelling, including mid-opening dismissal.
            const style = getComputedStyle(glass)
            const current = { width: style.width, height: style.height,
                transform: `translate(${parseFloat(style.left) || 0}px, ${parseFloat(style.top) || 0}px)`,
                borderRadius: style.borderRadius, fill: style.fill }
            glass.style.left = glass.style.top = '0px'
            animations.current.forEach(animation => animation.finish())
            animations.current.forEach(animation => animation.cancel())
            animations.current = []
            const options = { duration: 380, easing: interactive ? 'linear' : 'cubic-bezier(.4, 0, .2, 1)', fill: 'both' as const }
            const exit = glass.animate([current, origin.current], options)
            const fade = content.current!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, fill: 'both' })
            const wash = backdrop.current!.animate([{ backdropFilter: 'blur(12px)', backgroundColor: 'rgb(0 0 0 / .12)' }, { backdropFilter: 'blur(0px)', backgroundColor: 'rgb(0 0 0 / 0)' }], options)
            const grain = glass.querySelector('.compose-paper-grain')!.animate([{ opacity: 0 }, { opacity: 1 }], { ...options, delay: 160, duration: 220 })
            animations.current.push(exit, fade, wash, grain)
            const pencil = source?.querySelector<HTMLCanvasElement>('.compose-volume')
            const paper = source?.querySelector<SVGSVGElement>('.compose-art')
            const reflections = paper?.querySelectorAll<SVGElement>('.compose-reflection')
            const restingPaper = measurePaper(source)
            // Animate the actual idle artwork, including both blur layers and its
            // green fill. The final frame is identical to the source reflection.
            shadowMark.current!.replaceChildren(...Array.from(reflections ?? [], reflection => {
                const copy = reflection.cloneNode(true) as SVGElement
                copy.removeAttribute('class')
                copy.style.removeProperty('opacity')
                return copy
            }))
            reflections?.forEach(reflection => { reflection.style.opacity = '0' })
            pencilMotion?.restore(false)
            if (pencil) pencil.style.visibility = 'hidden'
            // Crossfade the actual SVG paper (including its reflection and shadow).
            if (paper) {
                paper.style.visibility = 'visible'
                animations.current.push(paper.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 380, duration: 120, fill: 'both' }))
            }
            const handoff = glass.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 380, duration: 120, fill: 'both' })
            animations.current.push(handoff)
            const canvas = orbitCanvas.current
            const context = canvas?.getContext('2d')
            const flipDelay = 110
            const flipDuration = 480
            const pencilHandoff = flipDelay + flipDuration
            let idlePencilVisible = false
            function orbit(elapsed: number) {
                const raw = Math.max(0, Math.min(1, (elapsed - flipDelay) / flipDuration))
                const progress = raw * raw * (3 - 2 * raw)
                // orbit() renders into the source canvas too. Once the overlay
                // reaches its resting pose, preserve that copy and restore the
                // source's idle camera before revealing it underneath.
                if (canvas && context && pencilMotion && (elapsed < pencilHandoff || !idlePencilVisible)) {
                    // Use the visible paper's actual browser geometry, including
                    // the crossfade to the SVG. No second animated rectangle.
                    const host = backdrop.current!
                    const bounds = host.getBoundingClientRect()
                    const scaleX = bounds.width / host.offsetWidth
                    const scaleY = bounds.height / host.offsetHeight
                    const moving = glass.getBoundingClientRect()
                    const resting = restingPaper ?? moving
                    const blend = Math.max(0, Math.min(1, (elapsed - 380) / 120))
                    const mix = (a: number, b: number) => a + (b - a) * blend
                    const left = mix(moving.left, resting.left)
                    const top = mix(moving.top, resting.top)
                    const width = mix(moving.width, resting.width) / scaleX
                    const height = mix(moving.height, resting.height) / scaleY
                    const radius = mix(parseFloat(getComputedStyle(glass).borderTopLeftRadius), 26)
                    const pose = composePencilOrbitPose(progress)
                    const arrival = Math.min(1, Math.max(0, (elapsed - flipDelay) / 90))
                    const clip = shadowClip.current!
                    const svg = shadowSvg.current!
                    const mark = shadowMark.current!
                    Object.assign(clip.style, {
                        display: 'block', left: `${(left - bounds.left) / scaleX}px`, top: `${(top - bounds.top) / scaleY}px`,
                        width: `${width}px`, height: `${height}px`, borderRadius: `${radius}px`,
                    })
                    svg.style.left = `${width * (88.0909 - 33) / 109 - 88.0909}px`
                    Object.assign(mark.style, {
                        transform: `translate(${pose.x - 88.0909 + pose.wave * 10}px, ${167.265 - pose.y - 83.0634 + pose.wave * 8}px) rotate(${-pose.angle}rad) scale(${1 + pose.wave * .2}, ${1 - pose.wave * .2})`,
                        filter: `blur(${pose.wave * 7}px)`, opacity: String((1 - pose.wave * .55) * arrival),
                    })
                    canvas.style.display = 'block'
                    canvas.style.opacity = String(arrival)
                    canvas.style.left = `${(left - bounds.left) / scaleX + width * (88.0909 - 33) / 109 - 88.0909}px`
                    canvas.style.top = `${(top - bounds.top) / scaleY - 36.2651 - COMPOSE_PENCIL_HEADROOM}px`
                    pencilMotion.orbit(progress, { width, height, radius })
                    // Give the rotating pencil space above the paper; the canvas
                    // bounds must not become a second, unrelated clipping edge.
                    if (canvas.width !== pencilMotion.canvas.width || canvas.height !== pencilMotion.canvas.height) {
                        canvas.width = pencilMotion.canvas.width
                        canvas.height = pencilMotion.canvas.height
                    }
                    canvas.style.height = `${167.265 + COMPOSE_PENCIL_HEADROOM}px`
                    context.clearRect(0, 0, canvas.width, canvas.height)
                    context.drawImage(pencilMotion.canvas, 0, 0)
                }
            }
            const duration = 690
            const canvasFade = canvas?.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 590, duration: 100, fill: 'forwards' })
            if (canvasFade) animations.current.push(canvasFade)
            animations.current.push(shadowClip.current!.animate([{ opacity: 1 }, { opacity: 0 }], { delay: 590, duration: 100, fill: 'forwards' }))
            reflections?.forEach(reflection => animations.current.push(reflection.animate([{ opacity: 0 }, { opacity: .17 }], { delay: 590, duration: 100, fill: 'both' })))
            let elapsed = 0
            const seek = (time: number) => {
                elapsed = Math.max(0, Math.min(duration, time))
                animations.current.forEach(animation => { animation.pause(); animation.currentTime = elapsed })
                paintSurface.current()
                orbit(elapsed)
                const showIdle = elapsed >= pencilHandoff
                if (showIdle && !idlePencilVisible) pencilMotion?.restore(false)
                idlePencilVisible = showIdle
                if (pencil) pencil.style.visibility = showIdle ? 'visible' : 'hidden'
            }
            const settle = (dismiss: boolean) => {
                cancelAnimationFrame(orbitFrame.current)
                const from = elapsed
                const to = dismiss ? duration : 0
                const travel = Math.max(120, Math.abs(to - from))
                const started = performance.now()
                function tick(now: number) {
                    const progress = Math.min(1, (now - started) / travel)
                    const eased = dismiss ? progress : 1 - (1 - progress) ** 3
                    seek(from + (to - from) * eased)
                    if (progress < 1) { orbitFrame.current = requestAnimationFrame(tick); return }
                    if (dismiss) { onClosedRef.current(); return }
                    animations.current.forEach(animation => animation.cancel())
                    animations.current = []
                    exitMotion.current = null
                    for (const property of ['left', 'top', 'width', 'height', 'transform', 'border-radius', 'fill']) glass.style.removeProperty(property)
                    paintSurface.current()
                    if (paper) paper.style.visibility = 'hidden'
                    if (pencil) pencil.style.visibility = 'hidden'
                    reflections?.forEach(reflection => { reflection.style.opacity = '' })
                    if (canvas) canvas.style.display = 'none'
                    shadowClip.current!.style.display = 'none'
                }
                orbitFrame.current = requestAnimationFrame(tick)
            }
            exitMotion.current = { seek, settle }
            seek(0)
        }
    }, [source, pencilMotion])

    useLayoutEffect(() => {
        if (!closing) return
        startExit.current()
        exitMotion.current?.settle(true)
    }, [closing])

    function pointerDown(event: PointerEvent<HTMLElement>) {
        if (closing || exitMotion.current || !event.isPrimary || event.button !== 0) return
        const panel = dialog.current!
        const bounds = panel.getBoundingClientRect()
        drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, scale: bounds.height / panel.offsetHeight, distance: Math.max(180, panel.offsetHeight * .65), lastY: event.clientY, time: performance.now(), velocity: 0, progress: 0, claimed: false }
        suppressClick.current = false
    }

    function pointerMove(event: PointerEvent<HTMLElement>) {
        const gesture = drag.current
        if (!gesture || gesture.pointer !== event.pointerId) return
        const dy = (event.clientY - gesture.y) / gesture.scale
        const dx = (event.clientX - gesture.x) / gesture.scale
        if (!gesture.claimed) {
            if ((Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) || dy < -8) { drag.current = null; return }
            if (dy < 8) return
            gesture.claimed = true
            suppressClick.current = true
            event.currentTarget.setPointerCapture(event.pointerId)
            // Complete the entrance before taking ownership of its reverse morph.
            animations.current.forEach(animation => animation.finish())
            if (!prefersReducedMotion()) startExit.current(true)
        }
        event.preventDefault()
        const now = performance.now()
        gesture.velocity = (event.clientY - gesture.lastY) / gesture.scale / Math.max(1, now - gesture.time)
        gesture.lastY = event.clientY
        gesture.time = now
        gesture.progress = Math.max(0, Math.min(1, dy / gesture.distance))
        // The finger controls the 380ms surface morph; the pencil handoff
        // completes after release instead of compressing the drag into it.
        exitMotion.current?.seek(gesture.progress * 380)
    }

    function pointerEnd(event: PointerEvent<HTMLElement>, cancelled = false) {
        const gesture = drag.current
        if (!gesture || gesture.pointer !== event.pointerId) return
        drag.current = null
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
        if (!gesture.claimed) return
        const velocity = performance.now() - gesture.time < 100 ? gesture.velocity : 0
        const dismiss = !cancelled && (gesture.progress > .35 || (gesture.progress > .04 && velocity > .65))
        if (dismiss) onDismiss()
        else exitMotion.current?.settle(false)
    }

    return <div ref={backdrop} className='messages-modal-backdrop compose-dialog-backdrop' style={{ '--compose-screen-radius': `${SCREEN_CORNER_RADIUS}px` } as CSSProperties}>
        <section ref={dialog} className='messages-modal compose-dialog' role='dialog' aria-modal='true' aria-label='New message' inert={closing}
            onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={event => pointerEnd(event)} onPointerCancel={event => pointerEnd(event, true)}
            onLostPointerCapture={event => {
                // Touch implicitly captures the original child. Transferring that
                // capture to the sheet bubbles a lost event from the child first.
                if (event.target === event.currentTarget && !event.currentTarget.hasPointerCapture(event.pointerId)) pointerEnd(event, true)
            }}
            onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false } }}>
            <div ref={surface} className='compose-dialog-surface' aria-hidden='true'><svg className='compose-dialog-shape'><path ref={surfaceShape} /></svg><div className='compose-paper-grain' /></div>
            <div ref={content} className='compose-dialog-content'>{children}</div>
        </section>
        <div ref={shadowClip} className='compose-orbit-shadow' aria-hidden='true'>
            <svg ref={shadowSvg} width='175' height='167.265' viewBox='0 0 175 167.265' overflow='visible'><g ref={shadowMark} /></svg>
        </div>
        <canvas ref={orbitCanvas} className='compose-orbit-pencil' aria-hidden='true' />
    </div>
}
