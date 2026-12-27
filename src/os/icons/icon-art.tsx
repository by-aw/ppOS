import type { CSSProperties, RefObject } from 'react'
import { memo } from 'react'
import { cn } from '../../lib/cn'
import { type PullVector, pullTransform } from './icon-pull'
import { RENDER_SCALE } from './render-scale'
import type { IconBlend, IconLayer } from './types'

const BLEND_CLASS: Record<IconBlend, string | undefined> = {
    normal: undefined,
    'plus-lighter': 'mix-blend-plus-lighter',
    screen: 'mix-blend-screen',
    overlay: 'mix-blend-overlay',
    'soft-light': 'mix-blend-soft-light',
}

const SETTLE_EASE = 'duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
const SPRING_EASE = 'duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]'

const GLYPH_SCALE = 1.06

export interface IconArtMotion {
    float?: number
    shiftX?: number
    shiftY?: number
    pull?: PullVector
}

interface IconArtProps extends IconArtMotion {
    layer: IconLayer
    imageRef?: RefObject<HTMLImageElement | null>
    launchShell?: boolean
}

function IconArt({ layer, float = 0, shiftX = 0, shiftY = 0, pull, imageRef, launchShell = false }: IconArtProps) {
    if (layer.hidden) return null

    return (
        <img
            ref={imageRef}
            src={layer.src}
            alt=''
            draggable={false}
            data-launch-shell={launchShell ? '' : undefined}
            className={cn(
                'icon-art absolute inset-0 size-full transition-[opacity,transform,filter] motion-reduce:transition-none',
                pull ? SPRING_EASE : SETTLE_EASE,
                BLEND_CLASS[layer.blend],
            )}
            style={layerStyle(layer, float, shiftX, shiftY, pull)}
        />
    )
}

export function layerStyle(layer: IconLayer, float: number, shiftX: number, shiftY: number, pull?: PullVector): CSSProperties {
    const scale = (layer.scale ?? 1) * (1 + (GLYPH_SCALE - 1) * float)
    const x = (layer.x ?? 0) + shiftX
    const y = (layer.y ?? 0) + shiftY
    const base = `translate(${x}%, ${y}%) scale(${scale}) rotate(${layer.rotate ?? 0}deg)`
    const style: CSSProperties = {
        opacity: layer.opacity ?? 1,
        transform: pull ? `${base} ${pullTransform(pull)}` : base,
        transformOrigin: 'center',
        filter: layerFilter(layer, float),
    }
    return style
}

function layerFilter(layer: IconLayer, float: number) {
    const filters: string[] = []
    if (layer.blur) filters.push(`blur(${layer.blur * RENDER_SCALE}px)`)
    if (layer.brightness !== undefined && layer.brightness !== 1) filters.push(`brightness(${layer.brightness})`)
    if (layer.saturate !== undefined && layer.saturate !== 1) filters.push(`saturate(${layer.saturate})`)
    if (layer.hue) filters.push(`hue-rotate(${layer.hue}deg)`)
    // Keep the filter chain stable as hover enters/leaves Safari's compositor.
    if (isGlyphFile(layer)) {
        const lift = float * RENDER_SCALE
        filters.push(`drop-shadow(0 ${6 * lift}px ${8 * lift}px rgb(0 0 0 / ${0.18 * float}))`)
    }
    return filters.length > 0 ? filters.join(' ') : undefined
}

function isGlyphFile(layer: IconLayer) {
    const file = decodeURIComponent(layer.src.split('?')[0]?.split('/').pop() ?? '')
    return file.startsWith('glyph')
}

export default memo(IconArt)
