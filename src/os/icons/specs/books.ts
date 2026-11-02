import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/books/glyph.webp'

export const books: AppIconSpec = {
    id: 'books',
    label: 'Books',
    background: 'linear-gradient(0deg, #f58d22 0%, #ff9500 100%)',
    layers: [
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimVivid,
        art(glyph),
    ],
}
