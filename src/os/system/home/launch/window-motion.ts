import { springTiming } from '../../../../lib/spring'
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../../device/dimensions'
import type { IosSettings } from './launch-settings'
import { SPLASH_GLYPH_SELECTOR } from './launch-splash'
import type { LaunchOrigin } from './motion-utils'
import { closeKeyframes, lerp, openKeyframes, type WindowFrame } from './window-frame'

export type WindowDirection = 'open' | 'close'

function windowKeyframe(frame: WindowFrame): Keyframe {
    const scaleX = frame.width / SCREEN_WIDTH
    const scaleY = frame.height / SCREEN_HEIGHT
    return {
        transformOrigin: '0px 0px',
        translate: `${frame.x}px ${frame.y}px`,
        scale: `${scaleX} ${scaleY}`,
        clipPath: `inset(0px round ${frame.radius / scaleX}px / ${frame.radius / scaleY}px)`,
    }
}

function glyphKeyframe(settings: IosSettings) {
    return (frame: WindowFrame, openness: number): Keyframe => {
        const scale = lerp(1, settings.glyphScale, openness)
        return { scale: `${(scale * SCREEN_WIDTH) / frame.width} ${(scale * SCREEN_HEIGHT) / frame.height}` }
    }
}

function animatePath(
    node: HTMLElement,
    origin: LaunchOrigin,
    direction: WindowDirection,
    settings: IosSettings,
    toKeyframe: (frame: WindowFrame, openness: number) => Keyframe,
) {
    if (direction === 'open') {
        return node.animate(openKeyframes(origin, toKeyframe), { ...springTiming(settings.spring), fill: 'forwards' })
    }
    const { keyframes, duration } = closeKeyframes(origin, settings, toKeyframe)
    return node.animate(keyframes, { duration, easing: 'linear', fill: 'forwards' })
}

export function animateWindowFrame(
    layer: HTMLElement,
    origin: LaunchOrigin,
    direction: WindowDirection,
    settings: IosSettings,
): Animation[] {
    const animations = [animatePath(layer, origin, direction, settings, windowKeyframe)]
    const glyph = layer.querySelector<HTMLElement>(SPLASH_GLYPH_SELECTOR)
    if (glyph) animations.push(animatePath(glyph, origin, direction, settings, glyphKeyframe(settings)))
    return animations
}
