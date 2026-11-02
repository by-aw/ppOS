import type { RippleSettings } from './launch-settings'
import { currentScale, exitKeyframes, settle } from './motion-utils'

const EASING = 'cubic-bezier(0.32, 0, 0.67, 0)'

function centerOf(node: HTMLElement) {
    const rect = node.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

export async function animateRipple(origin: HTMLElement, others: readonly HTMLElement[], settings: RippleSettings) {
    const pressed = currentScale(origin)
    const center = centerOf(origin)
    const unit = origin.getBoundingClientRect().width / pressed || 1
    const ripple = others.map((node) => {
        const point = centerOf(node)
        return { node, delay: (Math.hypot(point.x - center.x, point.y - center.y) / unit) * settings.step }
    })
    const originDelay = Math.max(0, ...ripple.map((item) => item.delay)) + settings.hold
    const keyframes = exitKeyframes(settings.scale, settings.blur)
    const timing = { duration: settings.duration, easing: EASING }

    await settle([
        ...ripple.map(({ node, delay }) => node.animate(keyframes, { ...timing, delay, fill: 'forwards' })),
        origin.animate(exitKeyframes(settings.scale, settings.blur, pressed), { ...timing, delay: originDelay, fill: 'both' }),
    ])
}
