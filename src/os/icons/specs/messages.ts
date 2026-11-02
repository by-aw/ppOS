import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/messages/glyph.webp'
import shineLeft from '../assets/messages/shine-left.webp'
import shineRight from '../assets/messages/shine-right.webp'

export const messages: AppIconSpec = {
    id: 'messages',
    label: 'Messages',
    background: 'linear-gradient(178.894deg, #68ff36 -71.752%, #a3ee22 99.053%)',
    layers: [
        SHELL.gloss,
        art(glyph),
        SHELL.highlight,
        SHELL.rimMono,
        art(shineLeft, 'screen'),
        art(shineRight, 'screen'),
    ],
}
