import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import hands from '../assets/clock/hands.webp'

export const clock: AppIconSpec = {
    id: 'clock',
    label: 'Clock',
    background: '#313131',
    layers: [
        SHELL.dialShadow,
        SHELL.dialRing,
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimMono,
        art(hands),
    ],
}
