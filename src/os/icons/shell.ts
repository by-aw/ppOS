import type { IconBlend, IconLayer, ShellId } from './types'
import dialRing from './assets/shell/dial-ring.webp'
import dialShadow from './assets/shell/dial-shadow.webp'
import gloss from './assets/shell/gloss.webp'
import highlight from './assets/shell/highlight.webp'
import rimMono from './assets/shell/rim-mono.webp'
import rimVivid from './assets/shell/rim-vivid.webp'
import sheen from './assets/shell/sheen.webp'
import { art } from './layers'

function shell(id: ShellId, src: string, blend: IconBlend = 'normal', opacity?: number): IconLayer {
    return { ...art(src, blend, opacity), shell: id }
}

export const SHELL: Record<ShellId, IconLayer> = {
    gloss: shell('gloss', gloss, 'plus-lighter', 0.21),
    highlight: shell('highlight', highlight, 'plus-lighter'),
    rimMono: shell('rimMono', rimMono, 'overlay'),
    rimVivid: shell('rimVivid', rimVivid, 'overlay'),
    dialShadow: shell('dialShadow', dialShadow, 'normal', 0.34),
    dialRing: shell('dialRing', dialRing),
    sheen: shell('sheen', sheen),
}
