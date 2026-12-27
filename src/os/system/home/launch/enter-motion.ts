import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import { springTiming } from '../../../../lib/spring'
import { morphsFromIcon, type IosSettings, type LaunchSettings } from './launch-settings'
import { SPLASH_GLYPH_SELECTOR, SPLASH_SELECTOR, SPLASH_SHELL_SELECTOR } from './launch-splash'
import type { LaunchOrigin } from './motion-utils'
import { animateWindowFrame } from './window-motion'

export const ENTER_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'
export const ENTER_BLUR = 8
export const REDUCED_FADE = 150
export const FADE_OUT: Keyframe[] = [{ opacity: 1 }, { opacity: 0 }]

export function fadeOutFrames(node: HTMLElement): Keyframe[] {
    // Fade the blended image itself, preserving its configured opacity. An
    // animated parent would isolate the reflection from the icon background.
    return [{ opacity: getComputedStyle(node).opacity }, { opacity: 0 }]
}

export function enterDuration(settings: LaunchSettings) {
    if (morphsFromIcon(settings.style)) return springTiming(settings.ios.spring).duration
    return settings[settings.style].enterDuration
}

export function animateEnter(layer: HTMLElement, origin: LaunchOrigin, settings: LaunchSettings): Animation[] {
    if (prefersReducedMotion()) {
        return [layer.animate(FADE_OUT, { duration: REDUCED_FADE, easing: 'linear', direction: 'reverse' })]
    }
    if (morphsFromIcon(settings.style)) return animateIosEnter(layer, origin, settings.ios)

    const { enterDuration: duration, enterScale } = settings[settings.style]
    return [
        layer.animate(
            [
                { opacity: 0, filter: `blur(${ENTER_BLUR}px)`, scale: enterScale },
                { opacity: 1, filter: 'blur(0px)', scale: 1 },
            ],
            { duration, easing: ENTER_EASING },
        ),
    ]
}

function animateIosEnter(layer: HTMLElement, origin: LaunchOrigin, settings: IosSettings) {
    const animations = animateWindowFrame(layer, origin, 'open', settings)
    const fade = (node: HTMLElement | null, duration: number, delay = 0) => {
        if (node) animations.push(node.animate(fadeOutFrames(node), { delay, duration, easing: 'linear', fill: 'forwards' }))
    }

    fade(layer.querySelector<HTMLElement>(SPLASH_GLYPH_SELECTOR), settings.glyphFade)
    for (const shell of layer.querySelectorAll<HTMLElement>(SPLASH_SHELL_SELECTOR)) fade(shell, settings.shellFade)
    fade(layer.querySelector<HTMLElement>(SPLASH_SELECTOR), settings.crossfade, settings.revealDelay)

    return animations
}
