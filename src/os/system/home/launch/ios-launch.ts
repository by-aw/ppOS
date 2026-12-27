import { springTiming } from '../../../../lib/spring'
import type { IosSettings } from './launch-settings'
import type { LaunchOrigin } from './motion-utils'
import { closeTiming } from './window-frame'
import { closingOrigin } from './exit-motion'

const UNBLUR_EASING = 'cubic-bezier(0.5, 0, 0.75, 0)'

function backdropFilter(settings: IosSettings) {
    return `blur(${settings.homeBlur}px) brightness(${settings.homeBrightness})`
}

export function animateIosHome(home: HTMLElement, launchOrigin: LaunchOrigin, settings: IosSettings) {
    const transformOrigin = `${launchOrigin.x}px ${launchOrigin.y}px`
    return [
        home.animate(
            [
                { transformOrigin, scale: 1, filter: 'blur(0px) brightness(1)' },
                { transformOrigin, scale: settings.homeScale, filter: backdropFilter(settings) },
            ],
            { ...springTiming(settings.spring), fill: 'forwards' },
        ),
    ]
}

export function animateHomeReverse(home: HTMLElement, launchOrigin: LaunchOrigin, settings: IosSettings) {
    const transformOrigin = `${launchOrigin.x}px ${launchOrigin.y}px`
    return [
        home.animate(
            [
                { transformOrigin, scale: settings.homeScale, filter: backdropFilter(settings) },
                { transformOrigin, scale: 1, filter: 'blur(0px) brightness(1)' },
            ],
            { ...springTiming(settings.spring), fill: 'both' },
        ),
    ]
}

export function animateIosReturn(home: HTMLElement, icon: HTMLElement | null, launchOrigin: LaunchOrigin, settings: IosSettings) {
    const { duration } = closeTiming(closingOrigin(launchOrigin), settings)
    const transformOrigin = `${launchOrigin.x}px ${launchOrigin.y}px`
    const animations = [
        home.animate(
            [
                { transformOrigin, scale: settings.homeScale },
                { transformOrigin, scale: 1 },
            ],
            { ...springTiming(settings.spring), delay: settings.liftDuration, fill: 'backwards' },
        ),
        home.animate([{ filter: backdropFilter(settings) }, { filter: 'blur(0px) brightness(1)' }], {
            duration,
            easing: UNBLUR_EASING,
        }),
    ]
    if (icon) animations.push(icon.animate([{ opacity: 0 }, { opacity: 0 }], { duration }))
    return animations
}
