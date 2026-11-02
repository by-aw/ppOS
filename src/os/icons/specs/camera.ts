import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/camera/glyph.webp'
import lens from '../assets/camera/lens.webp'

export const camera: AppIconSpec = {
    id: 'camera',
    label: 'Camera',
    background: 'linear-gradient(178.894deg, #cbcbcb -71.752%, #656565 99.053%)',
    layers: [
        SHELL.gloss,
        SHELL.highlight,
        art(glyph),
        art(lens, 'screen'),
        SHELL.rimMono,
    ],
}
