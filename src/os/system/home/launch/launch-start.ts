import { syncStart, timelineNow } from './motion-utils.ts'

// No effect may advance while React mounts the app or prepares its geometry.
// Begin every native effect and the JS physics on the same fresh frame.
export function startTogether(animations: readonly Animation[], startPhysics: (now: number) => void) {
    for (const animation of animations) {
        animation.pause()
        animation.currentTime = 0
    }
    const handle = requestAnimationFrame(now => {
        const nativeTime = timelineNow() ?? now
        startPhysics(now)
        for (const animation of animations) animation.play()
        syncStart(animations, nativeTime)
    })
    return () => cancelAnimationFrame(handle)
}
