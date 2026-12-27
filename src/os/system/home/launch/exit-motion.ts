import { PULSE_V2_CONTRACT_DURATION, PULSE_V2_DURATION } from './pulse/pulse-v2'
import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import { closeFrameFor } from './close-handoff'
import { ENTER_BLUR, ENTER_EASING, FADE_OUT, REDUCED_FADE, fadeOutFrames } from './enter-motion'
import { morphsFromIcon, type IosSettings, type LaunchSettings } from './launch-settings'
import { SPLASH_GLYPH_SELECTOR, SPLASH_SELECTOR, SPLASH_SHELL_SELECTOR } from './launch-splash'
import type { LaunchOrigin } from './motion-utils'
import { pulseReturnTiming } from './pulse/pulse-physics'
import { animatePulseV2Close, animateCloseMorph, animateHeldFade, animateWindowFrame, clearWindowFrame, reverseWindowFrame } from './window-motion'
import type { WindowFrame } from './window-frame'

export function closingOrigin(origin: LaunchOrigin): LaunchOrigin {
    return { ...origin, size: origin.restSize }
}

export function closesIntoIcon(settings: LaunchSettings) {
    return morphsFromIcon(settings.style) || settings.style === 'pop'
}

function animateIntoIcon(layer: HTMLElement, origin: LaunchOrigin, ios: IosSettings, from: WindowFrame | null) {
    const closed = closingOrigin(origin)
    const animations = from ? animateCloseMorph(layer, from, closed, ios) : animateWindowFrame(layer, closed, 'close', ios)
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

function animatePulseExit(layer: HTMLElement, origin: LaunchOrigin, settings: LaunchSettings, from: WindowFrame | null) {
    const { ios, pulse } = settings
    const closed = closingOrigin(origin)
    const v2 = settings.style === 'pulse-v2'
    const animations = v2 ? animatePulseV2Close(layer, from, closed, ios) : from ? animateCloseMorph(layer, from, closed, ios) : reverseWindowFrame(layer, closed, ios)
    const { closeDuration, duration: total } = v2 ? { closeDuration: PULSE_V2_CONTRACT_DURATION * 0.58, duration: PULSE_V2_DURATION } : pulseReturnTiming(pulse, ios)
    const fade = (node: HTMLElement | null, duration: number, delay = 0) => {
        if (!node) return
        animations.push(
            node.animate(fadeOutFrames(node), {
                delay: Math.max(0, closeDuration - delay - duration),
                duration,
                easing: 'linear',
                fill: 'both',
                direction: 'reverse',
            }),
        )
    }
    fade(layer.querySelector<HTMLElement>(SPLASH_GLYPH_SELECTOR), ios.glyphFade)
    for (const shell of layer.querySelectorAll<HTMLElement>(SPLASH_SHELL_SELECTOR)) fade(shell, ios.shellFade)
    fade(layer.querySelector<HTMLElement>(SPLASH_SELECTOR), ios.crossfade, ios.revealDelay)
    animations.push(layer.animate([{ opacity: 1 }, { opacity: 1 }], { duration: total }))
    return animations
}

export function animateExit(layer: HTMLElement, origin: LaunchOrigin, settings: LaunchSettings): Animation[] {
    const from = closeFrameFor(layer)
    if (prefersReducedMotion()) {
        clearWindowFrame(layer)
        return [layer.animate(FADE_OUT, { duration: REDUCED_FADE, easing: 'linear', fill: 'forwards' })]
    }

    if (settings.style === 'pulse' || settings.style === 'pulse-v2') return animatePulseExit(layer, origin, settings, from)
    if (closesIntoIcon(settings)) return animateIntoIcon(layer, origin, settings.ios, from)
    const { enterDuration: duration, enterScale } = settings.ripple
    if (!from) {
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
    return animateHeldFade(layer, from, enterScale, ENTER_BLUR, duration, ENTER_EASING)
}
