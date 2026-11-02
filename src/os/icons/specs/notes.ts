import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/notes/glyph.webp'

export const notes: AppIconSpec = {
    id: 'notes',
    label: 'Notes',
    background: '#ffd665',
    layers: [
        SHELL.gloss,
        art(glyph),
        SHELL.highlight,
        SHELL.rimVivid,
    ],
}
