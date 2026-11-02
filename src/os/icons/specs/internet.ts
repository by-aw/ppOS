import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/internet/glyph.webp'

export const internet: AppIconSpec = {
    id: 'internet',
    label: 'Internet',
    background: 'linear-gradient(180deg, #ffd5cd -19.902%, #ff57a0 100%)',
    layers: [
        SHELL.gloss,
        { ...SHELL.highlight, blend: 'normal', opacity: 0.73 },
        SHELL.rimMono,
        art(glyph),
    ],
}
