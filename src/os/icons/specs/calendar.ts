import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/calendar/glyph.webp'

export const calendar: AppIconSpec = {
    id: 'calendar',
    label: 'Calendar',
    background: 'linear-gradient(0deg, #ff0048 0%, #ff0055 100%)',
    layers: [
        art(glyph),
        SHELL.gloss,
        SHELL.sheen,
        SHELL.highlight,
        SHELL.rimMono,
    ],
}
