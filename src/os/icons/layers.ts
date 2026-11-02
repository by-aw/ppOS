import type { IconBlend, IconLayer } from './types'

export function art(src: string, blend: IconBlend = 'normal', opacity?: number): IconLayer {
    return { src, blend, opacity }
}
