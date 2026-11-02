import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/calculator/glyph.webp'

export const calculator: AppIconSpec = {
    id: 'calculator',
    label: 'Calculator',
    background: 'linear-gradient(178.894deg, #cbcbcb -71.752%, #656565 99.053%)',
    layers: [
        SHELL.gloss,
        art(glyph),
        SHELL.highlight,
        SHELL.rimMono,
        SHELL.sheen,
    ],
}
