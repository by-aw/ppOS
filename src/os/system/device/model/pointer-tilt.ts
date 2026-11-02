import { MathUtils } from 'three'

const MAX_PITCH = MathUtils.degToRad(10)
const MAX_YAW = MathUtils.degToRad(14)
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

export interface Tilt {
    x: number
    y: number
}

export function trackPointerTilt(tilt: Tilt, onChange: () => void) {
    if (window.matchMedia(REDUCED_MOTION).matches) return () => undefined

    const handlePointerMove = (event: PointerEvent) => {
        if (event.buttons !== 0) return
        tilt.x = ((event.clientY / window.innerHeight) * 2 - 1) * MAX_PITCH
        tilt.y = ((event.clientX / window.innerWidth) * 2 - 1) * MAX_YAW
        onChange()
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', handlePointerMove)
}
