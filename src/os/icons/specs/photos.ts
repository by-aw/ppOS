import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/photos/glyph.webp'

export const photos: AppIconSpec = {
    id: 'photos',
    label: 'Photos',
    background: 'linear-gradient(0deg, #ff00ae 0%, #ff009d 100%)',
    layers: [
        art(glyph),
        SHELL.gloss,
        { ...SHELL.highlight, opacity: 0.4 },
        { ...SHELL.highlight, opacity: 0.4 },
        { ...SHELL.highlight, opacity: 0.4 },
        SHELL.highlight,
        SHELL.rimVivid,
    ],
}
