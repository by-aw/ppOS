import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/video-call/glyph.webp'

export const videoCall: AppIconSpec = {
    id: 'video-call',
    label: 'Video Call',
    background: 'linear-gradient(178.894deg, #68ff36 -71.752%, #a3ee22 99.053%)',
    layers: [
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimVivid,
        art(glyph),
    ],
}
