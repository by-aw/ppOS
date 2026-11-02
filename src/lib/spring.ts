export interface Spring {
    response: number
    dampingRatio: number
}

export interface SpringTiming {
    duration: number
    easing: string
}

export interface SpringSampler {
    duration: number
    at: (ms: number) => number
}

const SAMPLES = 64
const SETTLE_THRESHOLD = 0.002
const SETTLE_STEP = 0.004
const MAX_SECONDS = 4

function springPosition(t: number, omega: number, zeta: number, velocity: number) {
    if (zeta >= 1) return 1 - Math.exp(-omega * t) * (1 + (omega - velocity) * t)
    const damped = omega * Math.sqrt(1 - zeta * zeta)
    const envelope = Math.exp(-zeta * omega * t)
    return 1 - envelope * (Math.cos(damped * t) + ((zeta * omega - velocity) / damped) * Math.sin(damped * t))
}

export function springSampler({ response, dampingRatio }: Spring, velocity = 0): SpringSampler {
    const omega = (2 * Math.PI) / (response / 1000)
    const zeta = Math.max(0.05, dampingRatio)
    const position = (seconds: number) => springPosition(seconds, omega, zeta, velocity)

    let settled = 0
    for (let t = 0; t <= MAX_SECONDS; t += SETTLE_STEP) {
        if (Math.abs(1 - position(t)) > SETTLE_THRESHOLD) settled = t
    }
    const duration = Math.round((settled + SETTLE_STEP) * 1000)

    return { duration, at: (ms) => (ms >= duration ? 1 : position(ms / 1000)) }
}

export function springTiming(spring: Spring): SpringTiming {
    const { duration, at } = springSampler(spring)
    const points = Array.from({ length: SAMPLES + 1 }, (_, index) => at((index / SAMPLES) * duration).toFixed(4))
    return { duration, easing: `linear(${points.join(', ')})` }
}
