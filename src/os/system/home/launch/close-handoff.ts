import type { WindowFrame } from './window-frame'

const frames = new WeakMap<HTMLElement, WindowFrame>()

export function setCloseFrame(layer: HTMLElement, frame: WindowFrame) {
    frames.set(layer, frame)
}

export function closeFrameFor(layer: HTMLElement) {
    return frames.get(layer) ?? null
}
