import type { IconBlend, IconLayer } from '../types'

export interface LayerPatch {
    opacity?: number
    blend?: IconBlend
    hidden?: boolean
    order?: number
    x?: number
    y?: number
    scale?: number
    rotate?: number
    blur?: number
    brightness?: number
    saturate?: number
    hue?: number
    linkAngle?: boolean
    detach?: boolean
}

export type LayerField = Exclude<keyof LayerPatch, 'detach' | 'linkAngle'>

export function applyPatch(base: IconLayer, patch: LayerPatch | undefined, order: number | undefined): IconLayer {
    const visual = applyVisual(base, patch)
    if (order === undefined || order === visual.order) return visual
    return { ...visual, order }
}

export function diffPatch(base: IconLayer, effective: IconLayer): LayerPatch {
    const patch: LayerPatch = {}
    if ((effective.opacity ?? 1) !== (base.opacity ?? 1)) patch.opacity = effective.opacity ?? 1
    if (effective.blend !== base.blend) patch.blend = effective.blend
    if (effective.hidden && !base.hidden) patch.hidden = true
    if ((effective.x ?? 0) !== (base.x ?? 0)) patch.x = effective.x ?? 0
    if ((effective.y ?? 0) !== (base.y ?? 0)) patch.y = effective.y ?? 0
    if ((effective.scale ?? 1) !== (base.scale ?? 1)) patch.scale = effective.scale ?? 1
    if ((effective.rotate ?? 0) !== (base.rotate ?? 0)) patch.rotate = effective.rotate ?? 0
    if ((effective.blur ?? 0) !== (base.blur ?? 0)) patch.blur = effective.blur ?? 0
    if ((effective.brightness ?? 1) !== (base.brightness ?? 1)) patch.brightness = effective.brightness ?? 1
    if ((effective.saturate ?? 1) !== (base.saturate ?? 1)) patch.saturate = effective.saturate ?? 1
    if ((effective.hue ?? 0) !== (base.hue ?? 0)) patch.hue = effective.hue ?? 0
    return patch
}

export function isEmptyPatch(patch: LayerPatch) {
    return !hasPatchKeys(patch)
}

function hasPatchKeys(patch: LayerPatch) {
    return (
        patch.opacity !== undefined ||
        patch.blend !== undefined ||
        patch.hidden === true ||
        patch.order !== undefined ||
        patch.x !== undefined ||
        patch.y !== undefined ||
        patch.scale !== undefined ||
        patch.rotate !== undefined ||
        patch.blur !== undefined ||
        patch.brightness !== undefined ||
        patch.saturate !== undefined ||
        patch.hue !== undefined ||
        patch.linkAngle === true ||
        patch.detach === true
    )
}

function applyVisual(base: IconLayer, patch: LayerPatch | undefined): IconLayer {
    if (!patch) return base
    const next: IconLayer = { ...base }
    let changed = false

    if (patch.opacity !== undefined && patch.opacity !== (base.opacity ?? 1)) {
        next.opacity = patch.opacity
        changed = true
    }
    if (patch.blend !== undefined && patch.blend !== base.blend) {
        next.blend = patch.blend
        changed = true
    }
    if (patch.hidden && !base.hidden) {
        next.hidden = true
        changed = true
    }
    changed = assignNumber(next, base, 'x', patch.x, 0) || changed
    changed = assignNumber(next, base, 'y', patch.y, 0) || changed
    changed = assignNumber(next, base, 'scale', patch.scale, 1) || changed
    changed = assignNumber(next, base, 'rotate', patch.rotate, 0) || changed
    changed = assignNumber(next, base, 'blur', patch.blur, 0) || changed
    changed = assignNumber(next, base, 'brightness', patch.brightness, 1) || changed
    changed = assignNumber(next, base, 'saturate', patch.saturate, 1) || changed
    changed = assignNumber(next, base, 'hue', patch.hue, 0) || changed

    return changed ? next : base
}

const NUMBER_FIELDS = ['opacity', 'order', 'x', 'y', 'scale', 'rotate', 'blur', 'brightness', 'saturate', 'hue'] as const

export function assignField(patch: LayerPatch, key: LayerField, value: LayerPatch[LayerField]) {
    const next: LayerPatch = { ...patch }
    if (key === 'hidden') {
        if (value === true) next.hidden = true
        else delete next.hidden
        return next
    }
    if (key === 'blend') {
        if (isBlend(value)) next.blend = value
        return next
    }
    if (typeof value === 'number' && isNumberField(key)) next[key] = round(value)
    return next
}

function isNumberField(key: LayerField): key is (typeof NUMBER_FIELDS)[number] {
    return (NUMBER_FIELDS as readonly string[]).includes(key)
}

function isBlend(value: LayerPatch[LayerField]): value is IconBlend {
    return value === 'normal' || value === 'plus-lighter' || value === 'screen' || value === 'overlay' || value === 'soft-light'
}

function round(value: number) {
    return Math.round(value * 1000) / 1000
}

function assignNumber(
    next: IconLayer,
    base: IconLayer,
    key: 'x' | 'y' | 'scale' | 'rotate' | 'blur' | 'brightness' | 'saturate' | 'hue',
    value: number | undefined,
    fallback: number,
) {
    if (value === undefined || value === (base[key] ?? fallback)) return false
    next[key] = value
    return true
}
