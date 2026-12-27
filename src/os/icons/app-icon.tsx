import type { CSSProperties, KeyboardEvent } from 'react'
import { memo, useLayoutEffect, useRef } from 'react'
import { cn } from '../../lib/cn'
import type { IconMotion } from '../system/home/icon-motion'
import CalendarDots from './calendar-dots'
import IconArt, { layerStyle, type IconArtMotion } from './icon-art'
import { APP_ICONS } from './registry'
import { RENDER_SCALE } from './render-scale'
import type { AppIconId, IconLayer } from './types'
import { parseBackground } from './tweaks/background'
import { selectIcon, useIconAppearance } from './tweaks/use-icon-appearance'

const REST_MOTION: IconMotion = { x: 0, y: 0, scale: 1, influence: 0, cursorX: 0, cursorY: 0 }
const GLYPH_SHIFT = 6
const BACKGROUND_SHIFT = -5
const GLYPH_TRACKING_PREFIXES = ['glyph', 'lens', 'shine'] as const

export type MotionPainter = (motion: IconMotion) => void

interface AppIconProps {
    id: AppIconId
    className?: string
    motion?: IconMotion
    onOpen?: (id: AppIconId) => void
    registerMotion?: (id: AppIconId, paint: MotionPainter | null) => void
    launchShells?: boolean
}

const ACTIVATION_KEYS = new Set(['Enter', ' '])

function AppIcon({ id, className, motion = REST_MOTION, onOpen, registerMotion, launchShells = false }: AppIconProps) {
    const { background, layers } = useIconAppearance(id)
    const nodeRef = useRef<HTMLDivElement>(null)
    const liveMotion = useRef(motion)
    const glyphRef = useRef<HTMLImageElement>(null)
    const gazeX = motion.cursorX * motion.influence
    const gazeY = motion.cursorY * motion.influence

    useLayoutEffect(() => {
        if (!registerMotion || !nodeRef.current) return
        const node = nodeRef.current
        const surface = node.firstElementChild as HTMLElement
        const backdrop = surface.firstElementChild as HTMLElement
        const images = [...surface.querySelectorAll<HTMLImageElement>(':scope > .icon-art')]
        const calendarMask = surface.querySelector<SVGElement>('[data-calendar-mask]')
        const movingLayers = orderedLayers(layers).filter(({ layer }) => !layer.hidden)
            .map(({ layer }, index) => ({ layer, image: images[index] }))
            .filter(({ layer }) => layer.hover === 'pull' || tracksGlyph(layer))
        let previous: IconMotion | null = null
        const paint: MotionPainter = (next) => {
            liveMotion.current = next
            const gx = next.cursorX * next.influence
            const gy = next.cursorY * next.influence
            if (previous && previous.x === next.x && previous.y === next.y && previous.scale === next.scale
                && previous.influence === next.influence
                && previous.cursorX * previous.influence === gx && previous.cursorY * previous.influence === gy) return
            previous = next
            writeStyle(node, placementStyle(next))
            writeStyle(surface, { transform: `scale(${next.scale / RENDER_SCALE})` })
            writeStyle(backdrop, { transform: `translate(${gx * BACKGROUND_SHIFT}%, ${gy * BACKGROUND_SHIFT}%)` })
            movingLayers.forEach(({ layer, image }) => {
                if (!image) return
                const { float = 0, shiftX = 0, shiftY = 0, pull } = layerMotion(layer, next.influence, gx, gy)
                const style = layerStyle(layer, float, shiftX, shiftY, pull)
                writeStyle(image, { transform: style.transform, filter: style.filter })
                if (calendarMask && image === glyphRef.current) {
                    writeStyle(calendarMask, { transform: style.transform })
                }
            })
        }
        paint(liveMotion.current)
        registerMotion(id, paint)
        return () => registerMotion(id, null)
    }, [id, background, layers, registerMotion])

    const handleClick = () => {
        if (import.meta.env.DEV) selectIcon(id)
        onOpen?.(id)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!onOpen || !ACTIVATION_KEYS.has(event.key)) return
        event.preventDefault()
        onOpen(id)
    }

    return (
        <div
            ref={nodeRef}
            role={onOpen ? 'button' : 'img'}
            tabIndex={onOpen ? 0 : undefined}
            aria-label={APP_ICONS[id].label}
            className={cn(
                'icon-hover-motion relative aspect-square shrink-0',
                (import.meta.env.DEV || onOpen) && 'cursor-pointer',
                onOpen && 'icon-pressable',
                className,
            )}
            data-icon={id}
            style={placementStyle(motion)}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
        >
            <div className='icon-hover-motion absolute isolate overflow-hidden rounded-full' style={surfaceStyle(motion.scale)}>
                <div
                    className='icon-parallax pointer-events-none absolute inset-[-16%]'
                    style={backgroundStyle(background, gazeX, gazeY)}
                />
                {orderedLayers(layers).map(({ layer, index }) => (
                    <IconArt
                        key={index}
                        layer={layer}
                        launchShell={launchShells && !!layer.shell}
                        {...layerMotion(layer, motion.influence, gazeX, gazeY)}
                        imageRef={id === 'calendar' && isGlyphFile(layer) ? glyphRef : undefined}
                    />
                ))}
                {id === 'calendar' ? <CalendarDots source={glyphRef} /> : null}
            </div>
        </div>
    )
}

function placementStyle(motion: IconMotion) {
    const style: CSSProperties = { transform: `translate(${motion.x}px, ${motion.y}px)` }
    if (motion.influence > 0.65) style.zIndex = 3
    else if (motion.scale > 1.04) style.zIndex = 2
    style.zIndex ??= ''
    return style
}

function surfaceStyle(scale: number): CSSProperties {
    return {
        inset: `${(1 - RENDER_SCALE) * 50}%`,
        // Keep Safari's composited, filtered layers inside the circle during hover.
        clipPath: 'circle(50%)',
        willChange: 'transform',
        transform: `scale(${scale / RENDER_SCALE})`,
    }
}

function backgroundStyle(background: string, gazeX: number, gazeY: number) {
    const style: CSSProperties & { '--icon-angle'?: string } = {
        background,
        transform: `translate(${gazeX * BACKGROUND_SHIFT}%, ${gazeY * BACKGROUND_SHIFT}%)`,
    }
    const parsed = parseBackground(background)
    if (parsed.kind !== 'linear') return style

    style['--icon-angle'] = `${parsed.angle}deg`
    style.background = `linear-gradient(var(--icon-angle), ${parsed.from} ${parsed.fromStop}%, ${parsed.to} ${parsed.toStop}%)`
    return style
}

function layerMotion(layer: IconLayer, influence: number, gazeX: number, gazeY: number): IconArtMotion {
    if (layer.hover === 'pull') return { pull: { x: gazeX, y: gazeY, strength: influence } }
    if (!tracksGlyph(layer)) return {}
    return { float: influence, shiftX: gazeX * GLYPH_SHIFT, shiftY: gazeY * GLYPH_SHIFT }
}

function layerFile(layer: IconLayer) {
    return decodeURIComponent(layer.src.split('?')[0]?.split('/').pop() ?? '')
}

function tracksGlyph(layer: IconLayer) {
    return GLYPH_TRACKING_PREFIXES.some((prefix) => layerFile(layer).startsWith(prefix))
}

function isGlyphFile(layer: IconLayer) {
    return layerFile(layer).startsWith('glyph')
}

function orderedLayers(layers: readonly IconLayer[]) {
    const items = layers.map((layer, index) => ({
        layer,
        index,
        order: layer.order ?? index,
    }))
    if (items.every((item) => item.order === item.index)) return items
    return items.sort((a, b) => a.order - b.order || a.index - b.index)
}

// Keep hover writes outside React and avoid invalidating unchanged artwork.
function writeStyle(node: HTMLElement | SVGElement, style: CSSProperties) {
    for (const [key, value] of Object.entries(style)) {
        const property = key as keyof CSSStyleDeclaration
        const next = value === undefined ? '' : String(value)
        if (node.style[property] !== next) {
            node.style.setProperty(key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`), next)
        }
    }
}

export default memo(AppIcon)
