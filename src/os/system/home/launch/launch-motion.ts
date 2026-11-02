import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import { animateIosHome, animateIosReturn } from './ios-launch'
import { getLaunchSettings, homeMorphSettings, morphsFromIcon } from './launch-settings'
import { launchItems, nextFrame, type LaunchOrigin } from './motion-utils'
import { animatePop, animatePopReturn } from './pop-launch'
import { blurFovIn, clearFov } from './pulse/pulse-fov'
import { pushPulse } from './pulse/pulse-physics'
import { animateRipple } from './ripple-launch'

export interface Launch {
    origin: LaunchOrigin
    reveal: Promise<number | null>
}

export function startLaunch(root: HTMLElement, originId: string): Launch | null {
    const nodes = launchItems(root)
    const origin = nodes.find((node) => node.dataset.icon === originId)
    if (!origin) return null

    const launchOrigin: LaunchOrigin = {
        x: origin.offsetLeft + origin.offsetWidth / 2,
        y: origin.offsetTop + origin.offsetHeight / 2,
        size: visualSize(origin),
        restSize: origin.offsetWidth,
    }
    return { origin: launchOrigin, reveal: animate(root, origin, nodes, launchOrigin) }
}

export function startReturn(root: HTMLElement, iconId: string, origin: LaunchOrigin): Animation[] {
    const settings = getLaunchSettings()
    if (prefersReducedMotion()) return []
    const nodes = launchItems(root)
    const icon = nodes.find((node) => node.dataset.icon === iconId) ?? null
    if (settings.style === 'pulse') {
        return [
            ...animateIosReturn(root, icon, origin, homeMorphSettings(settings)),
            ...clearFov(root, origin, settings.pulse, settings.ios),
        ]
    }
    if (morphsFromIcon(settings.style)) return animateIosReturn(root, icon, origin, homeMorphSettings(settings))
    if (settings.style === 'pop') {
        return animatePopReturn(
            icon,
            nodes.filter((node) => node !== icon),
            origin,
            settings,
        )
    }
    return []
}

function visualSize(icon: HTMLElement) {
    const surface = icon.firstElementChild
    const box = icon.getBoundingClientRect().width
    if (!surface || box === 0) return icon.offsetWidth
    return (icon.offsetWidth * surface.getBoundingClientRect().width) / box
}

async function animate(root: HTMLElement, origin: HTMLElement, nodes: readonly HTMLElement[], launchOrigin: LaunchOrigin) {
    if (prefersReducedMotion()) return null
    const settings = getLaunchSettings()
    const others = nodes.filter((node) => node !== origin)
    if (morphsFromIcon(settings.style)) {
        await nextFrame()
        const startTime = animateIosHome(root, launchOrigin, homeMorphSettings(settings))
        if (settings.style === 'pulse') {
            pushPulse(root, origin, launchOrigin, settings.pulse, settings.ios, startTime)
            blurFovIn(root, settings.pulse, settings.ios, startTime)
        }
        return startTime
    }
    if (settings.style === 'pop') await animatePop(origin, others, settings.pop)
    else await animateRipple(origin, others, settings.ripple)
    return null
}
