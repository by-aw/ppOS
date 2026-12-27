import { PULSE_V2_DURATION, pulseV2Release, pulseV2Landing } from './pulse/pulse-v2'
import { springTiming } from '../../../../lib/spring'
import { SCREEN_CORNER_RADIUS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../device/dimensions'
import type { IosSettings } from './launch-settings'
import { SPLASH_GLYPH_SELECTOR } from './launch-splash'
import type { LaunchOrigin } from './motion-utils'
import { closeKeyframes, iconFrame, lerp, mixFrame, openKeyframes, type WindowFrame } from './window-frame'

const MORPH_SAMPLES = 24

export type WindowDirection = 'open' | 'close'

export function applyWindowFrame(layer: HTMLElement, frame: WindowFrame) {
    const keyframe = windowKeyframe(frame)
    layer.style.transformOrigin = '0px 0px'
    layer.style.translate = String(keyframe.translate)
    layer.style.scale = String(keyframe.scale)
    layer.style.clipPath = String(keyframe.clipPath)
}

export function clearWindowFrame(layer: HTMLElement) {
    layer.style.translate = ''
    layer.style.scale = ''
    layer.style.clipPath = ''
}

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

function reverseKeyframes(keyframes: Keyframe[]) {
    return keyframes.map((_, index) => ({ ...keyframes[keyframes.length - index - 1], offset: index / (keyframes.length - 1) }))
}

export function reverseWindowFrame(layer: HTMLElement, origin: LaunchOrigin, settings: IosSettings) {
    const timing: KeyframeAnimationOptions = { ...springTiming(settings.spring), fill: 'both' }
    const animations = [layer.animate(reverseKeyframes(openKeyframes(origin, windowKeyframe)), timing)]
    const glyph = layer.querySelector<HTMLElement>(SPLASH_GLYPH_SELECTOR)
    if (glyph) animations.push(glyph.animate(reverseKeyframes(openKeyframes(origin, glyphKeyframe(settings))), timing))
    return animations
}

export function animateHeldFade(layer: HTMLElement, from: WindowFrame, grow: number, blur: number, duration: number, easing: string) {
    const to: WindowFrame = {
        x: from.x - (from.width * (grow - 1)) / 2,
        y: from.y - (from.height * (grow - 1)) / 2,
        width: from.width * grow,
        height: from.height * grow,
        radius: from.radius,
    }
    const animation = layer.animate(
        [
            { ...windowKeyframe(from), opacity: 1, filter: 'blur(0px)' },
            { ...windowKeyframe(to), opacity: 0, filter: `blur(${blur}px)` },
        ],
        { duration, easing, fill: 'forwards' },
    )
    clearWindowFrame(layer)
    return [animation]
}

export function animateCloseMorph(layer: HTMLElement, from: WindowFrame, origin: LaunchOrigin, settings: IosSettings) {
    const frames = Array.from({ length: MORPH_SAMPLES + 1 }, (_, index) => mixFrame(from, iconFrame(origin), index / MORPH_SAMPLES))
    const timing: KeyframeAnimationOptions = { ...springTiming(settings.spring), fill: 'forwards' }
    const animations = [layer.animate(sampledKeyframes(frames, windowKeyframe), timing)]
    const glyph = layer.querySelector<HTMLElement>(SPLASH_GLYPH_SELECTOR)
    if (glyph) animations.push(glyph.animate(sampledKeyframes(frames, glyphKeyframe(settings)), timing))
    clearWindowFrame(layer)
    return animations
}

function sampledKeyframes(frames: WindowFrame[], toKeyframe: (frame: WindowFrame, openness: number) => Keyframe) {
    const last = frames.length - 1
    return frames.map((frame, index) => ({ ...toKeyframe(frame, 1 - index / last), offset: index / last }))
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

export function animatePulseV2Close(layer: HTMLElement, from: WindowFrame | null, origin: LaunchOrigin, settings: IosSettings) {
    const { energy, velocity } = pulseV2Release(layer)
    const start = from ?? { x: 0, y: 0, width: SCREEN_WIDTH, height: SCREEN_HEIGHT, radius: SCREEN_CORNER_RADIUS }
    const target = iconFrame(origin)
    const samples = Array.from({ length: 121 }, (_, index) => {
        const t = index / 120
        const { p, bounce } = pulseV2Landing(t, energy)
        const frame = mixFrame(start, target, p)
        const shrink = 1 - (0.025 + energy * 0.12) * bounce * p ** 6
        const width = frame.width * shrink
        const height = frame.height * shrink
        // Preserve upward release momentum, then let it decay into the landing.
        // The envelope and its derivative both vanish at the final frame.
        const carry = -Math.min(velocity, 3500) * (PULSE_V2_DURATION / 1000) * t * Math.exp(-12 * t) * (1 - t) ** 2
        const landing = -energy * 5 * bounce * p ** 6
        return { frame: { ...frame, x: frame.x + (frame.width - width) / 2, y: frame.y + (frame.height - height) / 2 + carry + landing, width, height, radius: frame.radius * shrink }, p, t }
    })
    const timing: KeyframeAnimationOptions = { duration: PULSE_V2_DURATION, easing: 'linear', fill: 'forwards' }
    const animations = [layer.animate(samples.map(({ frame, t }) => ({ ...windowKeyframe(frame), offset: t })), timing)]
    const glyph = layer.querySelector<HTMLElement>(SPLASH_GLYPH_SELECTOR)
    if (glyph) animations.push(glyph.animate(samples.map(({ frame, p, t }) => ({ ...glyphKeyframe(settings)(frame, 1 - p), offset: t })), timing))
    clearWindowFrame(layer)
    return animations
}
