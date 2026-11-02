import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import glyph from '../assets/weather/glyph.webp'

export const weather: AppIconSpec = {
    id: 'weather',
    label: 'Weather',
    background: 'linear-gradient(178.894deg, #68fcff -71.752%, #48d2f1 99.053%)',
    layers: [
        SHELL.gloss,
        art(glyph),
        SHELL.highlight,
        SHELL.rimMono,
    ],
}
