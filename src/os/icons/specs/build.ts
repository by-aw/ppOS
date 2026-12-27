import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import base from '../assets/build/base.webp'
import glyph from '../assets/build/glyph.svg'
import shadow from '../assets/build/glyph-shadow.svg'

export const build: AppIconSpec = {
    id: 'build',
    label: 'Build',
    background: '#fff',
    layers: [
        // Keep Figma's 510px artwork aligned with the shell, outside the enlarged backdrop.
        art(base),
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimVivid,
        art(shadow, 'soft-light'),
        art(shadow, 'soft-light'),
        art(glyph),
    ],
}
