import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/music/glyph.webp'
import shineLeft from '../assets/music/shine-left.webp'
import shineRight from '../assets/music/shine-right.webp'

export const music: AppIconSpec = {
    id: 'music',
    label: 'Music',
    background: 'linear-gradient(0deg, #ff0048 0%, #ff0055 100%)',
    layers: [
        SHELL.gloss,
        { ...SHELL.gloss, opacity: 0.42 },
        { ...SHELL.highlight, opacity: 0.51 },
        SHELL.highlight,
        SHELL.rimMono,
        art(glyph),
        art(shineLeft, 'plus-lighter'),
        art(shineRight, 'plus-lighter'),
    ],
}
