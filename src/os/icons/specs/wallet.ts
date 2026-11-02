import type { AppIconSpec } from '../types'
import { art } from '../layers'
import { SHELL } from '../shell'
import base from '../assets/wallet/base.webp'
import glyph from '../assets/wallet/glyph.webp'

export const wallet: AppIconSpec = {
    id: 'wallet',
    label: 'Wallet',
    background: '#313131',
    layers: [
        art(base),
        SHELL.dialShadow,
        SHELL.dialRing,
        SHELL.gloss,
        SHELL.highlight,
        SHELL.rimMono,
        art(glyph),
    ],
}
