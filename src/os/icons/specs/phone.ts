import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/phone/glyph.webp'
import texture from '../assets/phone/texture.webp'

export const phone: AppIconSpec = {
    id: 'phone',
    label: 'Phone',
    background: 'linear-gradient(178.894deg, #68ff36 -71.752%, #a3ee22 99.053%)',
    layers: [
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimVivid,
        art(glyph),
        art(texture),
    ],
}
