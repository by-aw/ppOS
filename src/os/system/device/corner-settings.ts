import { SCREEN_CORNER_RADIUS } from './dimensions'

export const DEFAULT_CORNER_SETTINGS = {
    // Keep the DOM / scroll experiment selected by default.
    renderer: 'dom' as 'dom' | 'canvas',
    canvasStrength: 1,
    canvasCompression: .8,
    canvasQuality: 2,
    radius: SCREEN_CORNER_RADIUS,
    gap: 24,
    maxShift: 32,
    tuckDistance: 72,
    drop: 24,
    minScale: .88,
    guides: false,
}
const settings = { ...DEFAULT_CORNER_SETTINGS }
const listeners = new Set<() => void>()
export function getCornerSettings() { return settings }
export function setCornerSettings(next: Partial<typeof settings>) {
    if ((Object.keys(next) as (keyof typeof settings)[]).every(key => Object.is(settings[key], next[key]))) return
    Object.assign(settings, next)
    for (const listener of listeners) listener()
}
export function subscribeCornerSettings(listener: () => void) {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
}
