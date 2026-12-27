export type AppIconId =
    | 'camera'
    | 'phone'
    | 'messages'
    | 'internet'
    | 'weather'
    | 'clock'
    | 'video-call'
    | 'books'
    | 'notes'
    | 'photos'
    | 'app-market'
    | 'wallet'
    | 'mail'
    | 'calendar'
    | 'music'
    | 'calculator'
    | 'health'
    | 'build'

export type IconBlend = 'normal' | 'plus-lighter' | 'screen' | 'overlay' | 'soft-light'

export type IconHover = 'pull'

export type ShellId =
    | 'gloss'
    | 'highlight'
    | 'rimMono'
    | 'rimVivid'
    | 'dialShadow'
    | 'dialRing'
    | 'sheen'

export interface IconLayer {
    src: string
    blend: IconBlend
    opacity?: number
    shell?: ShellId
    hover?: IconHover
    hidden?: boolean
    order?: number
    x?: number
    y?: number
    scale?: number
    rotate?: number
    blur?: number
    brightness?: number
    saturate?: number
    hue?: number
}

export interface AppIconSpec {
    id: AppIconId
    label: string
    background: string
    layers: readonly IconLayer[]
}
