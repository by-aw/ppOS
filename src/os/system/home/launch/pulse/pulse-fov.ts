import { springTiming } from '../../../../../lib/spring'
import type { IosSettings, PulseSettings } from '../launch-settings'

export const FOV_ATTRIBUTE = 'data-fov-blur'

const FOV_SELECTOR = `:scope > [${FOV_ATTRIBUTE}]`
export const FOV_PROPERTY = '--fov-reach'
const FOV_CLEAR = '0%'
const FOV_FULL = '160%'

function fovLayer(home: HTMLElement) {
    return home.parentElement?.querySelector<HTMLElement>(FOV_SELECTOR) ?? null
}

function fovKeyframes(blur: number, from: string, to: string): Keyframe[] {
    const backdropFilter = `blur(${blur}px)`
    return [
        { backdropFilter, [FOV_PROPERTY]: from },
        { backdropFilter, [FOV_PROPERTY]: to },
    ]
}

export function holdFov(home: HTMLElement, blur: number) {
    const layer = fovLayer(home)
    if (!layer) return
    for (const animation of layer.getAnimations()) animation.cancel()
    layer.style.visibility = 'visible'
    layer.style.backdropFilter = `blur(${blur}px)`
    layer.style.setProperty(FOV_PROPERTY, FOV_FULL)
}

export function blurFovIn(home: HTMLElement, settings: PulseSettings, ios: IosSettings) {
    const layer = fovLayer(home)
    if (!layer) return []
    const animation = layer.animate(fovKeyframes(settings.homeBlur, FOV_CLEAR, FOV_FULL), {
        ...springTiming(ios.spring),
        fill: 'forwards',
    })
    return [animation]
}

export function clearFov(home: HTMLElement, settings: PulseSettings, ios: IosSettings) {
    const layer = fovLayer(home)
    if (!layer) return []
    const [from, to] = fovKeyframes(settings.homeBlur, FOV_FULL, FOV_CLEAR)
    return [
        layer.animate([{ ...from, visibility: 'visible' }, { ...to, visibility: 'hidden' }], {
            ...springTiming(ios.spring),
            fill: 'both',
        }),
    ]
}
