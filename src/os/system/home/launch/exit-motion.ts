import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import { ENTER_BLUR, ENTER_EASING, FADE_OUT, REDUCED_FADE } from './enter-motion'
import { morphsFromIcon, type IosSettings, type LaunchSettings } from './launch-settings'
import { SPLASH_SELECTOR } from './launch-splash'
import type { LaunchOrigin } from './motion-utils'
import { animateWindowFrame } from './window-motion'

export function closingOrigin(origin: LaunchOrigin): LaunchOrigin {
    return { ...origin, size: origin.restSize }
}

export function closesIntoIcon(settings: LaunchSettings) {
    return morphsFromIcon(settings.style) || settings.style === 'pop'
}

function animateIntoIcon(layer: HTMLElement, origin: LaunchOrigin, ios: IosSettings) {
    const animations = animateWindowFrame(layer, closingOrigin(origin), 'close', ios)
    const splash = layer.querySelector<HTMLElement>(SPLASH_SELECTOR)
    if (splash) {
        animations.push(
            splash.animate(FADE_OUT, {
                delay: ios.closeRevealDelay,
                duration: ios.closeCrossfade,
                easing: 'linear',
                fill: 'both',
                direction: 'reverse',
            }),
        )
    }
    return animations
}

export function animateExit(layer: HTMLElement, origin: LaunchOrigin, settings: LaunchSettings): Animation[] {
    if (prefersReducedMotion()) {
        return [layer.animate(FADE_OUT, { duration: REDUCED_FADE, easing: 'linear', fill: 'forwards' })]
    }

    if (closesIntoIcon(settings)) return animateIntoIcon(layer, origin, settings.ios)
    const { enterDuration: duration, enterScale } = settings.ripple
    return [
        layer.animate(
            [
                { opacity: 1, filter: 'blur(0px)', scale: 1 },
                { opacity: 0, filter: `blur(${ENTER_BLUR}px)`, scale: enterScale },
            ],
            { duration, easing: ENTER_EASING, fill: 'forwards' },
        ),
    ]
}