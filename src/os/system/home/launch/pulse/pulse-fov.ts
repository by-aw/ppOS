import { springTiming } from '../../../../../lib/spring'
import { closingOrigin } from '../exit-motion'
import type { IosSettings, PulseSettings } from '../launch-settings'
import { syncStart, type LaunchOrigin } from '../motion-utils'
import { closeTiming } from '../window-frame'

export const FOV_ATTRIBUTE = 'data-fov-blur'

const FOV_SELECTOR = `:scope > [${FOV_ATTRIBUTE}]`
const FOV_PROPERTY = '--fov-reach'
const FOV_CLEAR = '0%'
const FOV_FULL = '160%'
const CLEAR_EASING = 'cubic-bezier(0.4, 0, 0.6, 1)'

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

export function blurFovIn(home: HTMLElement, settings: PulseSettings, ios: IosSettings, startTime: number | null) {
    const layer = fovLayer(home)
    if (!layer) return
    const animation = layer.animate(fovKeyframes(settings.homeBlur, FOV_CLEAR, FOV_FULL), {
        ...springTiming(ios.spring),
        fill: 'forwards',
    })
    syncStart([animation], startTime)
}

export function clearFov(home: HTMLElement, origin: LaunchOrigin, settings: PulseSettings, ios: IosSettings) {
    const layer = fovLayer(home)
    if (!layer) return []
    const { duration } = closeTiming(closingOrigin(origin), ios)
    return [
        layer.animate(fovKeyframes(settings.homeBlur, FOV_FULL, FOV_CLEAR), {
            duration,
            easing: CLEAR_EASING,
            fill: 'backwards',
        }),
    ]
}
