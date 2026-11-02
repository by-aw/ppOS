import { colorLuminance, imageLuminance } from '../../../lib/luminance'

export type StatusbarTone = 'dark' | 'light'

export const BACKDROP_ATTRIBUTE = 'data-statusbar-backdrop'
export const INCOMING_ATTRIBUTE = 'data-statusbar-incoming'
export const PROBE_ATTRIBUTE = 'data-statusbar-probe'

export const INCOMING_STATE = {
    pending: 'pending',
    active: 'active',
} as const

const CONTRAST_CROSSOVER = 0.179

const DECLARED_LUMINANCE: Record<string, number> = {
    light: 1,
    dark: 0,
}

function elementLuminance(element: Element, region: DOMRect) {
    const declared = element.getAttribute(BACKDROP_ATTRIBUTE)
    if (declared !== null && declared in DECLARED_LUMINANCE) return DECLARED_LUMINANCE[declared]
    if (element instanceof HTMLImageElement) return imageLuminance(element, region)
    return colorLuminance(getComputedStyle(element).backgroundColor)
}

function regionLuminance(statusbar: HTMLElement, region: DOMRect, scope?: Element) {
    const x = region.left + region.width / 2
    const y = region.top + region.height / 2
    for (const element of document.elementsFromPoint(x, y)) {
        if (statusbar.contains(element) || (scope && !scope.contains(element))) continue
        const luminance = elementLuminance(element, region)
        if (luminance !== null) return luminance
    }
    return null
}

export function detectStatusbarTone(statusbar: HTMLElement, scope?: Element): StatusbarTone {
    const luminances = Array.from(statusbar.children)
        .map((child) => child.getBoundingClientRect())
        .filter((region) => region.width > 0 && region.height > 0)
        .map((region) => regionLuminance(statusbar, region, scope))
        .filter((luminance) => luminance !== null)

    if (luminances.length === 0) return 'dark'

    const average = luminances.reduce((sum, luminance) => sum + luminance, 0) / luminances.length
    return average > CONTRAST_CROSSOVER ? 'dark' : 'light'
}

export function probeStatusbarTone(statusbar: HTMLElement, scope: HTMLElement) {
    scope.setAttribute(PROBE_ATTRIBUTE, '')
    try {
        return detectStatusbarTone(statusbar, scope)
    } finally {
        scope.removeAttribute(PROBE_ATTRIBUTE)
    }
}
