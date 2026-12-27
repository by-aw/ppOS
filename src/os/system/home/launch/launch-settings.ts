import { useSyncExternalStore } from 'react'
import type { Spring } from '../../../../lib/spring'

export type LaunchStyle = 'ripple' | 'pop' | 'ios' | 'pulse' | 'pulse-v2'

export interface RippleSettings {
    pressDuration: number
    pressScale: number
    duration: number
    step: number
    hold: number
    scale: number
    blur: number
    enterDuration: number
    enterScale: number
}

export interface PopSettings {
    pressDuration: number
    pressScale: number
    duration: number
    scale: number
    blur: number
    enterDuration: number
    enterScale: number
    revealAt: number
}

export interface IosSettings {
    pressDuration: number
    pressBrightness: number
    spring: Spring
    glyphScale: number
    glyphFade: number
    shellFade: number
    revealDelay: number
    crossfade: number
    liftDuration: number
    liftScale: number
    liftDistance: number
    closeRevealDelay: number
    closeCrossfade: number
    homeScale: number
    homeBlur: number
    homeBrightness: number
}

export interface PulseSettings {
    convergeDuration: number
    convergeStrength: number
    convergeReach: number
    convergeScale: number
    release: Spring
    push: Spring
    pushGap: number
    homeScale: number
    homeBlur: number
}

export function morphsFromIcon(style: LaunchStyle): style is 'ios' | 'pulse' | 'pulse-v2' {
    return style === 'ios' || style === 'pulse' || style === 'pulse-v2'
}

export function homeMorphSettings(settings: LaunchSettings): IosSettings {
    if (settings.style === 'pulse-v2') return { ...settings.ios, homeScale: 1, homeBlur: 0, homeBrightness: 1 }
    if (settings.style !== 'pulse') return settings.ios
    return { ...settings.ios, homeScale: settings.pulse.homeScale, homeBlur: 0 }
}

export interface LaunchSettings {
    style: LaunchStyle
    ripple: RippleSettings
    pop: PopSettings
    ios: IosSettings
    pulse: PulseSettings
}

export const DEFAULT_LAUNCH_SETTINGS: LaunchSettings = {
    style: 'pulse-v2',
    pulse: {
        convergeDuration: 220,
        convergeStrength: 0.45,
        convergeReach: 300,
        convergeScale: 0.88,
        release: { response: 360, dampingRatio: 0.7 },
        push: { response: 420, dampingRatio: 0.75 },
        pushGap: 8,
        homeScale: 1.5,
        homeBlur: 5,
    },
    ripple: { pressDuration: 120, pressScale: 0.88, duration: 220, step: 30, hold: 20, scale: 0.6, blur: 14, enterDuration: 260, enterScale: 1.04 },
    pop: {
        pressDuration: 120,
        pressScale: 0.88,
        duration: 240,
        scale: 1.3,
        blur: 14,
        enterDuration: 260,
        enterScale: 0.85,
        revealAt: 0,
    },
    ios: {
        pressDuration: 80,
        pressBrightness: 0.7,
        spring: { response: 340, dampingRatio: 1 },
        glyphScale: 1.8,
        glyphFade: 90,
        shellFade: 80,
        revealDelay: 70,
        crossfade: 150,
        liftDuration: 130,
        liftScale: 0.86,
        liftDistance: 70,
        closeRevealDelay: 200,
        closeCrossfade: 100,
        homeScale: 1.12,
        homeBlur: 20,
        homeBrightness: 0.85,
    },
}

const STYLE_KEY = 'ppos:launch-style'

function isLaunchStyle(value: string | null): value is LaunchStyle {
    return value === 'ripple' || value === 'pop' || value === 'ios' || value === 'pulse' || value === 'pulse-v2'
}

function readStyle(): LaunchStyle {
    try {
        const value = localStorage.getItem(STYLE_KEY)
        if (isLaunchStyle(value)) return value
    } catch {
        return DEFAULT_LAUNCH_SETTINGS.style
    }
    return DEFAULT_LAUNCH_SETTINGS.style
}

function writeStyle(style: LaunchStyle) {
    try {
        localStorage.setItem(STYLE_KEY, style)
    } catch {
        return
    }
}

let settings: LaunchSettings = { ...DEFAULT_LAUNCH_SETTINGS, style: readStyle() }
const listeners = new Set<() => void>()

export function getLaunchSettings() {
    return settings
}

export function setLaunchSettings(next: LaunchSettings) {
    settings = next
    writeStyle(next.style)
    for (const listener of listeners) listener()
}

export function subscribeLaunchSettings(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function useLaunchSettings() {
    return useSyncExternalStore(subscribeLaunchSettings, getLaunchSettings, getLaunchSettings)
}
