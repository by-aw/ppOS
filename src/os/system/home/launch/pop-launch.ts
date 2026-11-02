import { springTiming } from '../../../../lib/spring'
import { closingOrigin } from './exit-motion'
import type { LaunchSettings, PopSettings } from './launch-settings'
import { currentScale, exitKeyframes, wait, type LaunchOrigin } from './motion-utils'
import { closeTiming } from './window-frame'

const POP_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)'

export async function animatePop(origin: HTMLElement, others: readonly HTMLElement[], settings: PopSettings) {
    const timing: KeyframeAnimationOptions = { duration: settings.duration, easing: POP_EASING, fill: 'forwards' }
    const keyframes = exitKeyframes(settings.scale, settings.blur)
    origin.animate(exitKeyframes(settings.scale, settings.blur, currentScale(origin)), timing)
    for (const node of others) node.animate(keyframes, timing)
    await wait(settings.duration * settings.revealAt)
}

export function animatePopReturn(
    icon: HTMLElement | null,
    others: readonly HTMLElement[],
    origin: LaunchOrigin,
    settings: LaunchSettings,
) {
    const { duration } = closeTiming(closingOrigin(origin), settings.ios)
    const keyframes = exitKeyframes(settings.pop.scale, settings.pop.blur).reverse()
    const timing: KeyframeAnimationOptions = {
        ...springTiming(settings.ios.spring),
        delay: settings.ios.liftDuration,
        fill: 'backwards',
    }
    const animations = others.map((node) => node.animate(keyframes, timing))
    if (icon) animations.push(icon.animate([{ opacity: 0 }, { opacity: 0 }], { duration }))
    return animations
}
