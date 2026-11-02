import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/mail/glyph.webp'

export const mail: AppIconSpec = {
    id: 'mail',
    label: 'Mail',
    background: 'linear-gradient(178.894deg, #68fcff -71.752%, #48d2f1 99.053%)',
    layers: [
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimMono,
        art(glyph),
    ],
}
