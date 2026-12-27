import { animatePulseV2Home, preparePulseV2Home } from './pulse/pulse-v2'
import { prefersReducedMotion } from '../../../../lib/reduced-motion'
import { fadeHeldIcons, releaseHeldIcons } from './home-gesture-motion'
import { animateHomeReverse, animateIosHome, animateIosReturn } from './ios-launch'
import { getLaunchSettings, homeMorphSettings, morphsFromIcon, type LaunchSettings } from './launch-settings'
import { launchItems, type LaunchOrigin } from './motion-utils'
import { animatePop, animatePopReturn } from './pop-launch'
import { blurFovIn, clearFov } from './pulse/pulse-fov'
import { layoutCenter } from './pulse/pulse-converge'
import { preparePushPulse, pullPulse, pulseReturnTiming } from './pulse/pulse-physics'
import { animateRipple } from './ripple-launch'

export interface Launch {
    origin: LaunchOrigin
    reveal: Promise<number | null>
}

export function startLaunch(root: HTMLElement, originId: string): Launch | null {
    const nodes = launchItems(root)
    const origin = nodes.find((node) => node.dataset.icon === originId)
    if (!origin) return null

    const center = layoutCenter(origin, root)
    const launchOrigin: LaunchOrigin = {
        x: center.x,
        y: center.y,
        size: visualSize(origin),
        restSize: origin.offsetWidth,
    }
    return { origin: launchOrigin, reveal: animate(origin, nodes) }
}

export function startReturn(root: HTMLElement, iconId: string, origin: LaunchOrigin): Animation[] {
    const settings = getLaunchSettings()
    if (prefersReducedMotion()) {
        releaseHeldIcons(root)
        return []
    }
    const icons = fadeHeldIcons(root)
    const nodes = launchItems(root)
    const icon = nodes.find((node) => node.dataset.icon === iconId) ?? null
    if (settings.style === 'pulse-v2') return [...icons, ...animatePulseV2Home(root, iconId, origin)]
    if (settings.style === 'pulse') {
        // The splash owns this slot until it unmounts. Overlapping both circles
        // doubles their antialiased reflection edges during the handoff.
        const held = icon ? [icon.animate([{ visibility: 'hidden' }, { visibility: 'hidden' }], {
            duration: pulseReturnTiming(settings.pulse, settings.ios).duration,
            fill: 'both',
        })] : []
        if (icon) {
            // Drop the frozen press scale before this icon becomes visible again.
            icon.style.setProperty('--icon-press-duration', '0ms')
            icon.style.scale = '1'
        }
        return [
            ...icons,
            ...held,
            ...animateHomeReverse(root, origin, homeMorphSettings(settings)),
            ...clearFov(root, settings.pulse, settings.ios),
            ...pullPulse(root, iconId, origin, settings.pulse, settings.ios),
        ]
    }
    if (morphsFromIcon(settings.style)) return [...icons, ...animateIosReturn(root, icon, origin, homeMorphSettings(settings))]
    if (settings.style === 'pop') {
        return [
            ...icons,
            ...animatePopReturn(
                icon,
                nodes.filter((node) => node !== icon),
                origin,
                settings,
            ),
        ]
    }
    return icons
}

// Prepare the home effects only after the app window has mounted. The caller
// starts this group and the window together from their first frame.
export function prepareHomeLaunch(root: HTMLElement, iconId: string, origin: LaunchOrigin, settings: LaunchSettings) {
    if (settings.style === 'pulse-v2') return { animations: preparePulseV2Home(root, iconId, origin), start: (_now: number) => {} }
    const animations = animateIosHome(root, origin, homeMorphSettings(settings))
    let start = (_now: number) => {}
    if (settings.style === 'pulse') {
        const pressed = launchItems(root).find(node => node.dataset.icon === iconId)
        if (pressed) start = preparePushPulse(root, pressed, origin, settings.pulse, settings.ios)
        animations.push(...blurFovIn(root, settings.pulse, settings.ios))
    }
    return { animations, start }
}

function visualSize(icon: HTMLElement) {
    const surface = icon.firstElementChild
    const box = icon.getBoundingClientRect().width
    if (!surface || box === 0) return icon.offsetWidth
    return (icon.offsetWidth * surface.getBoundingClientRect().width) / box
}

async function animate(origin: HTMLElement, nodes: readonly HTMLElement[]) {
    if (prefersReducedMotion()) return null
    const settings = getLaunchSettings()
    const others = nodes.filter((node) => node !== origin)
    if (morphsFromIcon(settings.style)) return null
    if (settings.style === 'pop') await animatePop(origin, others, settings.pop)
    else await animateRipple(origin, others, settings.ripple)
    return null
}
