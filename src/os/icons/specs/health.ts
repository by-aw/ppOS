import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/health/glyph.webp'

export const health: AppIconSpec = {
    id: 'health',
    label: 'Health',
    background: 'linear-gradient(0deg, #ff00ae 0%, #ff009d 100%)',
    layers: [
        SHELL.gloss,
        { ...SHELL.highlight, opacity: 0.4 },
        { ...SHELL.highlight, opacity: 0.4 },
        { ...SHELL.highlight, opacity: 0.4 },
        SHELL.highlight,
        SHELL.rimVivid,
        art(glyph),
    ],
}
