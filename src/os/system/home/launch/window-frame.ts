import { springSampler } from '../../../../lib/spring'
import { SCREEN_CORNER_RADIUS, SCREEN_HEIGHT, SCREEN_WIDTH } from '../../device/dimensions'
import type { IosSettings } from './launch-settings'
import type { LaunchOrigin } from './motion-utils'

const SAMPLES = 16
const CLOSE_SAMPLES = 32

export interface WindowFrame {
    x: number
    y: number
    width: number
    height: number
    radius: number
}

export interface TimedKeyframes {
    keyframes: Keyframe[]
    duration: number
}

type FrameKeyframe = (frame: WindowFrame, openness: number) => Keyframe

export function lerp(from: number, to: number, progress: number) {
    return from + (to - from) * progress
}

const SCREEN_FRAME: WindowFrame = { x: 0, y: 0, width: SCREEN_WIDTH, height: SCREEN_HEIGHT, radius: SCREEN_CORNER_RADIUS }

export function iconFrame(origin: LaunchOrigin): WindowFrame {
    const half = origin.size / 2
    return { x: origin.x - half, y: origin.y - half, width: origin.size, height: origin.size, radius: half }
}

function liftedFrame(settings: IosSettings): WindowFrame {
    const width = SCREEN_WIDTH * settings.liftScale
    const height = SCREEN_HEIGHT * settings.liftScale
    return {
        x: (SCREEN_WIDTH - width) / 2,
        y: (SCREEN_HEIGHT - height) / 2 - settings.liftDistance,
        width,
        height,
        radius: SCREEN_CORNER_RADIUS,
    }
}

export function mixFrame(from: WindowFrame, to: WindowFrame, progress: number): WindowFrame {
    return {
        x: lerp(from.x, to.x, progress),
        y: lerp(from.y, to.y, progress),
        width: lerp(from.width, to.width, progress),
        height: lerp(from.height, to.height, progress),
        radius: lerp(from.radius, to.radius, progress),
    }
}

export function openFrame(origin: LaunchOrigin, progress: number) {
    return mixFrame(iconFrame(origin), SCREEN_FRAME, progress)
}

export function openKeyframes(origin: LaunchOrigin, toKeyframe: FrameKeyframe): Keyframe[] {
    return Array.from({ length: SAMPLES + 1 }, (_, index) => {
        const progress = index / SAMPLES
        return { ...toKeyframe(openFrame(origin, progress), progress), offset: progress }
    })
}

export function closeTiming(origin: LaunchOrigin, settings: IosSettings) {
    const lifted = liftedFrame(settings)
    const liftSeconds = settings.liftDuration / 1000
    const shrinkRate = liftSeconds > 0 ? ((SCREEN_WIDTH - lifted.width) * 2) / liftSeconds : 0
    const remaining = Math.max(1, lifted.width - origin.size)
    const spring = springSampler(settings.spring, shrinkRate / remaining)
    return { lifted, spring, duration: settings.liftDuration + spring.duration }
}

export function closeKeyframes(origin: LaunchOrigin, settings: IosSettings, toKeyframe: FrameKeyframe): TimedKeyframes {
    const { lifted, spring, duration } = closeTiming(origin, settings)
    const end = iconFrame(origin)
    const keyframes = Array.from({ length: CLOSE_SAMPLES + 1 }, (_, index) => {
        const offset = index / CLOSE_SAMPLES
        const ms = offset * duration
        if (ms <= settings.liftDuration) {
            const lift = settings.liftDuration > 0 ? ms / settings.liftDuration : 1
            return { ...toKeyframe(mixFrame(SCREEN_FRAME, lifted, lift * lift), 1), offset }
        }
        const progress = spring.at(ms - settings.liftDuration)
        return { ...toKeyframe(mixFrame(lifted, end, progress), 1 - progress), offset }
    })
    return { keyframes, duration }
}
