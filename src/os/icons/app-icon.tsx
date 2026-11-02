import type { CSSProperties, KeyboardEvent } from 'react'
import { memo, useRef } from 'react'
import { cn } from '../../lib/cn'
import type { IconMotion } from '../system/home/icon-motion'
import CalendarDots from './calendar-dots'
import IconArt, { type IconArtMotion } from './icon-art'
import { APP_ICONS } from './registry'
import { RENDER_SCALE } from './render-scale'
import type { AppIconId, IconLayer } from './types'
import { parseBackground } from './tweaks/background'
import { selectIcon, useIconAppearance } from './tweaks/use-icon-appearance'

const REST_MOTION: IconMotion = { x: 0, y: 0, scale: 1, influence: 0, cursorX: 0, cursorY: 0 }
const GLYPH_SHIFT = 6
const BACKGROUND_SHIFT = -5
const GLYPH_TRACKING_PREFIXES = ['glyph', 'lens', 'shine'] as const

interface AppIconProps {
    id: AppIconId
    className?: string
    motion?: IconMotion
    onOpen?: (id: AppIconId) => void
}

const ACTIVATION_KEYS = new Set(['Enter', ' '])

function AppIcon({ id, className, motion = REST_MOTION, onOpen }: AppIconProps) {
    const { background, layers } = useIconAppearance(id)
    const glyphRef = useRef<HTMLImageElement>(null)
    const gazeX = motion.cursorX * motion.influence
    const gazeY = motion.cursorY * motion.influence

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
    return style
}

function surfaceStyle(scale: number): CSSProperties {
    return {
        inset: `${(1 - RENDER_SCALE) * 50}%`,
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

export default memo(AppIcon)
