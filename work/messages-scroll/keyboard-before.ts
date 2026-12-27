import type { KeyboardKeyframe } from '../../ui/keyboard/use-keyboard-dismiss'
import type { CornerMotion } from '../../system/device/use-device-corner-insets'

export type KeyboardMotion = {
    pin: boolean
    travel: number
    button: HTMLElement | null
    animations: Animation[]
    frame: number
}

type KeyboardHost = {
    history: HTMLElement
    frame: HTMLElement
    corners: CornerMotion | null
}

function contentOf(history: HTMLElement) {
    return history.firstElementChild instanceof HTMLElement ? history.firstElementChild : null
}

export function syncFooterCover(history: HTMLElement | null) {
    const root = history?.parentElement
    const footer = root?.querySelector('.chat-input-footer')
    if (!history || !root || !(footer instanceof HTMLElement)) {
        root?.style.removeProperty('--footer-cover')
        root?.style.removeProperty('--footer-soft')
        return
    }
    const cover = Math.max(0, history.getBoundingClientRect().bottom - footer.getBoundingClientRect().top)
    root.style.setProperty('--footer-cover', `${cover}px`)
    root.style.setProperty('--footer-soft', cover > 0 ? '48px' : '0px')
}

function clamp(progress: number) {
    return Math.min(1, Math.max(0, progress))
}

function shiftOf(motion: KeyboardMotion, progress: number) {
    return motion.travel * (1 - clamp(progress))
}

function place(content: HTMLElement, motion: KeyboardMotion, progress: number) {
    if (motion.button) motion.button.style.opacity = String(clamp(progress))
    if (!motion.pin) return
    const shift = shiftOf(motion, progress)
    content.style.transform = shift ? `translate3d(0, ${-shift}px, 0)` : ''
}

function stop(motion: KeyboardMotion) {
    cancelAnimationFrame(motion.frame)
    motion.frame = 0
    for (const animation of motion.animations) animation.cancel()
    motion.animations = []
}

export function beginKeyboardMotion(host: KeyboardHost, motion: KeyboardMotion, progress: number) {
    const content = contentOf(host.history)
    const footer = host.history.parentElement?.querySelector('.chat-input-footer')
    if (!content || !(footer instanceof HTMLElement)) return
    stop(motion)
    motion.button = host.history.parentElement?.querySelector('.start-message') ?? null
    if (!motion.travel) {
        const resting = Number.parseFloat(getComputedStyle(content).getPropertyValue('--chat-resting-inset')) || 44
        const gap = Number.parseFloat(getComputedStyle(content).getPropertyValue('--keyboard-gap')) || 12
        const edge = content.lastElementChild
        motion.pin = !!edge && host.history.getBoundingClientRect().bottom - edge.getBoundingClientRect().bottom < resting + 36
        motion.travel = footer.offsetHeight + gap - resting
    }
    content.style.willChange = 'transform'
    host.corners?.prepare(motion.pin ? -shiftOf(motion, progress) : 0)
    place(content, motion, progress)
    paintCorners(host, motion, progress)
    syncFooterCover(host.history)
}

function paintCorners(host: KeyboardHost, motion: KeyboardMotion, progress: number) {
    host.corners?.paint(motion.pin ? -shiftOf(motion, progress) : 0, clamp(progress))
}

export function moveKeyboard(host: KeyboardHost, motion: KeyboardMotion, progress: number) {
    const content = contentOf(host.history)
    if (!content) return
    place(content, motion, progress)
    paintCorners(host, motion, progress)
    syncFooterCover(host.history)
}

export function animateKeyboard(host: KeyboardHost, motion: KeyboardMotion, keyframes: KeyboardKeyframe[], timing: KeyframeAnimationOptions) {
    const content = contentOf(host.history)
    if (!content) return
    stop(motion)
    const animations: Animation[] = []
    if (motion.button) animations.push(motion.button.animate(keyframes.map(({ offset, progress }) => ({ offset, opacity: clamp(progress) })), timing))
    if (motion.pin) animations.push(content.animate(keyframes.map(({ offset, progress }) => ({ offset, transform: `translate3d(0, ${-shiftOf(motion, progress)}px, 0)` })), timing))
    const [lead] = animations
    if (!lead) return
    motion.animations = animations
    // Follow the same eased timeline as the keyboard, using cached bubble geometry.
    function paintFrame() {
        if (motion.animations !== animations) return
        const progress = lead.effect?.getComputedTiming().progress
        if (progress != null) {
            const end = keyframes.findIndex((keyframe, index) => index > 0 && keyframe.offset >= progress)
            const to = keyframes[end < 0 ? keyframes.length - 1 : end]
            const from = keyframes[Math.max(0, (end < 0 ? keyframes.length - 1 : end) - 1)]
            const fraction = (progress - from.offset) / (to.offset - from.offset || 1)
            paintCorners(host, motion, from.progress + (to.progress - from.progress) * fraction)
            syncFooterCover(host.history)
        }
        motion.frame = requestAnimationFrame(paintFrame)
    }
    motion.frame = requestAnimationFrame(paintFrame)
    lead.onfinish = () => {
        if (motion.animations !== animations) return
        place(content, motion, keyframes[keyframes.length - 1].progress)
        paintCorners(host, motion, keyframes[keyframes.length - 1].progress)
        syncFooterCover(host.history)
        stop(motion)
    }
}

export function settleKeyboard(host: KeyboardHost) {
    const content = contentOf(host.history)
    if (content) content.style.willChange = ''
    syncFooterCover(host.history)
}

export function clearKeyboard(frame: HTMLElement, history: HTMLElement | null, motion: KeyboardMotion) {
    stop(motion)
    const content = history ? contentOf(history) : null
    if (content) {
        content.style.transform = ''
        content.style.willChange = ''
    }
    frame.style.removeProperty('--keyboard-inset')
    history?.parentElement?.style.removeProperty('--keyboard-dismiss-progress')
    history?.parentElement?.style.removeProperty('--footer-cover')
    history?.parentElement?.style.removeProperty('--footer-soft')
    if (motion.button) motion.button.style.opacity = ''
    motion.pin = false
    motion.travel = 0
    motion.button = null
}
