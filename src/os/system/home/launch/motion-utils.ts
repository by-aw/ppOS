export interface LaunchOrigin {
    x: number
    y: number
    size: number
    restSize: number
}

const ITEM_SELECTOR = '[data-icon], [data-launch-item]'

export function launchItems(root: HTMLElement) {
    return [...root.querySelectorAll<HTMLElement>(ITEM_SELECTOR)]
}

export function exitKeyframes(scale: number, blur: number, from = 1): Keyframe[] {
    return [
        { scale: from, opacity: 1, filter: 'blur(0px)' },
        { scale, opacity: 0, filter: `blur(${blur}px)` },
    ]
}

export async function settle(animations: readonly Animation[]) {
    await Promise.allSettled(animations.map((animation) => animation.finished))
}

export function wait(ms: number) {
    return new Promise<void>((resolve) => window.setTimeout(resolve, ms))
}

export function nextFrame() {
    return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}

export function timelineNow() {
    const now = document.timeline.currentTime
    return typeof now === 'number' ? now : null
}

export function syncStart(animations: readonly Animation[], startTime: number | null) {
    if (startTime === null) return
    for (const animation of animations) animation.startTime = startTime
}

export function currentScale(node: HTMLElement) {
    const scale = Number.parseFloat(getComputedStyle(node).scale)
    return Number.isFinite(scale) ? scale : 1
}