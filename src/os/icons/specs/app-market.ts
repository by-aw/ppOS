import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/app-market/glyph.webp'
import outline from '../assets/app-market/outline.webp'

export const appMarket: AppIconSpec = {
    id: 'app-market',
    label: 'App Market',
    background: 'linear-gradient(179.086deg, #54b5f6 -3.68%, #2c80f9 99.215%)',
    layers: [
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimMono,
        { ...art(glyph), hover: 'pull' },
        { ...art(outline, 'normal', 0.82), hover: 'pull' },
    ],
}
