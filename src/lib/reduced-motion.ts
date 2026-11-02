const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion() {
    return window.matchMedia(REDUCED_MOTION).matches
}
