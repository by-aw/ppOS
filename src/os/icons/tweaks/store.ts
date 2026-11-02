import { APP_ICONS } from '../registry'
import type { AppIconId, IconLayer, ShellId } from '../types'
import { applyBackgroundEdit, gradientAngle, linkedRotation, parseBackground, wrapDegrees } from './background'
import { applyPatch, assignField, diffPatch, isEmptyPatch, type LayerField, type LayerPatch } from './patch'

export interface IconAppearance {
    background: string
    layers: readonly IconLayer[]
}

interface IconState {
    background?: string
    layers: Record<number, LayerPatch>
}

const state: {
    shell: Partial<Record<ShellId, LayerPatch>>
    icons: Partial<Record<AppIconId, IconState>>
} = {
    shell: {},
    icons: {},
}

let appearanceRev = 0
let silence = 0
let editAll = false
let selectedId: AppIconId = 'camera'
const listeners = new Set<() => void>()
const cache = new Map<AppIconId, { rev: number; value: IconAppearance | null }>()

export function subscribe(listener: () => void) {
    listeners.add(listener)
    return () => {
        listeners.delete(listener)
    }
}

export function getSelectedIcon() {
    return selectedId
}

export function setSelectedIcon(id: AppIconId) {
    if (selectedId === id) return
    selectedId = id
    emit()
}

export function getEditAll() {
    return editAll
}

export function setEditAll(on: boolean) {
    if (editAll === on) return
    editAll = on
    emit()
}

export function getIconOverlay(id: AppIconId): IconAppearance | null {
    const hit = cache.get(id)
    if (hit && hit.rev === appearanceRev) return hit.value

    const spec = APP_ICONS[id]
    const resolved = resolveIcon(id)
    const unchanged =
        resolved.background === spec.background &&
        resolved.layers.every((layer, index) => layer === spec.layers[index])
    const value = unchanged ? null : resolved
    cache.set(id, { rev: appearanceRev, value })
    return value
}

export function resolveIcon(id: AppIconId): IconAppearance {
    const spec = APP_ICONS[id]
    const icon = state.icons[id]
    const background = icon?.background ?? spec.background
    return {
        background,
        layers: spec.layers.map((layer, index) => resolveLayer(id, layer, icon?.layers[index], background)),
    }
}

export function isHighlightLinked(id: AppIconId, index: number) {
    const base = APP_ICONS[id].layers[index]
    if (base?.shell !== 'highlight') return false
    const iconPatch = state.icons[id]?.layers[index]
    if (iconPatch?.detach) return iconPatch.linkAngle === true
    return state.shell.highlight?.linkAngle === true
}

export function highlightOffset(id: AppIconId, absolute: number) {
    const angle = gradientAngle(iconBackground(id))
    const spec = gradientAngle(APP_ICONS[id].background)
    if (angle === undefined || spec === undefined) return wrapDegrees(absolute)
    return wrapDegrees(absolute - (angle - spec))
}

export function setHighlightLink(id: AppIconId, index: number, linked: boolean, shared: boolean) {
    const base = APP_ICONS[id].layers[index]
    if (base?.shell !== 'highlight') return
    if (shared) {
        const absolute = resolveIcon(id).layers[index]?.rotate ?? 0
        const next = highlightLinkPatch(state.shell.highlight ?? {}, linked, absolute, highlightOffset(id, absolute))
        if (isEmptyPatch(next)) delete state.shell.highlight
        else state.shell.highlight = next
        emitAppearance()
        return
    }
    batch(() => {
        const targets = editAll ? iconIds() : [id]
        for (const iconId of targets) {
            APP_ICONS[iconId].layers.forEach((layer, layerIndex) => {
                if (layer.shell !== 'highlight') return
                if (!editAll && layerIndex !== index) return
                const absolute = resolveIcon(iconId).layers[layerIndex]?.rotate ?? 0
                const icon = ensureIcon(iconId)
                icon.layers[layerIndex] = highlightLinkPatch(icon.layers[layerIndex] ?? {}, linked, absolute, highlightOffset(iconId, absolute))
                if (!icon.layers[layerIndex].detach && layer.shell) icon.layers[layerIndex].detach = true
                pruneIcon(iconId)
            })
        }
    })
}

export function isLayerShared(id: AppIconId, index: number) {
    const base = APP_ICONS[id].layers[index]
    if (!base?.shell) return false
    return state.icons[id]?.layers[index]?.detach !== true
}

export function writeBackground(id: AppIconId, background: string) {
    if (!editAll) {
        batch(() => writeIconBackground(id, background))
        return
    }
    const before = parseBackground(resolveIcon(id).background)
    const after = parseBackground(background)
    batch(() => {
        for (const iconId of iconIds()) {
            writeIconBackground(iconId, applyBackgroundEdit(resolveIcon(iconId).background, before, after))
        }
    })
}

export function writeLayerField(id: AppIconId, index: number, key: LayerField, value: LayerPatch[LayerField], shared: boolean) {
    const base = APP_ICONS[id].layers[index]
    if (!base || value === undefined) return

    if (shared && base.shell && key !== 'order') {
        const shell = base.shell
        batch(() => {
            writeShellField(shell, key, value)
            if (!editAll) return
            for (const iconId of iconIds()) {
                APP_ICONS[iconId].layers.forEach((layer, layerIndex) => {
                    if (layer.shell !== shell) return
                    if (state.icons[iconId]?.layers[layerIndex]?.detach !== true) return
                    writeIconLayerField(iconId, layerIndex, key, value, false)
                })
            }
        })
        return
    }

    if (!editAll) {
        writeIconLayerField(id, index, key, value, shared)
        return
    }

    batch(() => {
        if (base.shell && key !== 'order') {
            const shell = base.shell
            for (const iconId of iconIds()) {
                APP_ICONS[iconId].layers.forEach((layer, layerIndex) => {
                    if (layer.shell === shell) writeIconLayerField(iconId, layerIndex, key, value, false)
                })
            }
            return
        }
        for (const iconId of iconIds()) {
            if (APP_ICONS[iconId].layers[index]) writeIconLayerField(iconId, index, key, value, false)
        }
    })
}

export function setLayerShared(id: AppIconId, index: number, shared: boolean) {
    const base = APP_ICONS[id].layers[index]
    if (!base?.shell) return
    const shell = base.shell
    if (!editAll) {
        setIconLayerShared(id, index, shared)
        return
    }
    batch(() => {
        for (const iconId of iconIds()) {
            APP_ICONS[iconId].layers.forEach((layer, layerIndex) => {
                if (layer.shell === shell) setIconLayerShared(iconId, layerIndex, shared)
            })
        }
    })
}

export function moveLayer(id: AppIconId, index: number, direction: -1 | 1) {
    if (!editAll) {
        moveIconLayer(id, index, direction)
        return
    }
    batch(() => {
        for (const iconId of iconIds()) {
            if (APP_ICONS[iconId].layers[index]) moveIconLayer(iconId, index, direction)
        }
    })
}

function moveIconLayer(id: AppIconId, index: number, direction: -1 | 1) {
    const count = APP_ICONS[id].layers.length
    const sequence = resolveIcon(id)
        .layers.map((layer, layerIndex) => ({ layerIndex, order: layer.order ?? layerIndex }))
        .sort((a, b) => a.order - b.order || a.layerIndex - b.layerIndex)
        .map((item) => item.layerIndex)
    const from = sequence.indexOf(index)
    const to = from + direction
    if (from < 0 || to < 0 || to >= count) return

    const moved = sequence[from]
    if (moved === undefined) return
    sequence.splice(from, 1)
    sequence.splice(to, 0, moved)

    const icon = ensureIcon(id)
    sequence.forEach((layerIndex, position) => {
        const current = icon.layers[layerIndex] ?? {}
        if (position === layerIndex) {
            if (current.order === undefined) return
            const next = { ...current }
            delete next.order
            if (isEmptyPatch(next)) delete icon.layers[layerIndex]
            else icon.layers[layerIndex] = next
            return
        }
        icon.layers[layerIndex] = { ...current, order: position }
    })
    pruneIcon(id)
    emitAppearance()
}

export function resetIcon(id: AppIconId) {
    batch(() => {
        for (const iconId of editTargets(id)) clearIcon(iconId)
    })
}

export function resetShared() {
    if (Object.keys(state.shell).length === 0) return
    state.shell = {}
    emitAppearance()
}

function writeIconBackground(id: AppIconId, background: string) {
    const spec = APP_ICONS[id]
    const current = state.icons[id]?.background ?? spec.background
    if (background === current) return
    if (background === spec.background) {
        const icon = state.icons[id]
        if (!icon?.background) return
        delete icon.background
        pruneIcon(id)
        emitAppearance()
        return
    }
    ensureIcon(id).background = background
    emitAppearance()
}

function writeShellField(shell: ShellId, key: LayerField, value: LayerPatch[LayerField]) {
    const current = state.shell[shell] ?? {}
    const next = assignField(current, key, value)
    if (isEmptyPatch(next)) delete state.shell[shell]
    else state.shell[shell] = next
    emitAppearance()
}

function writeIconLayerField(id: AppIconId, index: number, key: LayerField, value: LayerPatch[LayerField], shared: boolean) {
    const base = APP_ICONS[id].layers[index]
    if (!base) return
    const icon = ensureIcon(id)
    const current = icon.layers[index] ?? {}
    const next = assignField(current, key, value)
    if (base.shell && key !== 'order' && !shared) next.detach = true
    icon.layers[index] = next
    pruneIcon(id)
    emitAppearance()
}

function setIconLayerShared(id: AppIconId, index: number, shared: boolean) {
    const base = APP_ICONS[id].layers[index]
    if (!base?.shell) return
    const icon = ensureIcon(id)
    const existing = icon.layers[index]
    if (shared) {
        if (existing?.order !== undefined) icon.layers[index] = { order: existing.order }
        else delete icon.layers[index]
    } else if (!existing?.detach) {
        const effective = resolveLayer(id, base, undefined, iconBackground(id))
        const patch = diffPatch(base, effective)
        patch.detach = true
        if (existing?.order !== undefined) patch.order = existing.order
        icon.layers[index] = patch
    }
    pruneIcon(id)
    emitAppearance()
}

function clearIcon(id: AppIconId) {
    if (!state.icons[id]) return
    delete state.icons[id]
    emitAppearance()
}

function editTargets(id: AppIconId) {
    return editAll ? iconIds() : [id]
}

function iconIds() {
    return Object.keys(APP_ICONS) as AppIconId[]
}

function batch(run: () => void) {
    const rev = appearanceRev
    silence += 1
    try {
        run()
    } finally {
        silence -= 1
    }
    if (appearanceRev !== rev) emit()
}

function highlightLinkPatch(current: LayerPatch, linked: boolean, absolute: number, offset: number) {
    const next: LayerPatch = { ...current }
    if (linked) next.linkAngle = true
    else delete next.linkAngle
    const rotate = linked ? offset : absolute
    if (rotate === 0) delete next.rotate
    else next.rotate = rotate
    return next
}

function iconBackground(id: AppIconId) {
    return state.icons[id]?.background ?? APP_ICONS[id].background
}

function resolveLayer(id: AppIconId, base: IconLayer, iconPatch: LayerPatch | undefined, background: string) {
    const shared = Boolean(base.shell) && iconPatch?.detach !== true
    const source = shared && base.shell ? state.shell[base.shell] : iconPatch
    const layer = applyPatch(base, source, iconPatch?.order)
    if (base.shell !== 'highlight' || source?.linkAngle !== true) return layer
    return withRotate(layer, linkedRotation(background, APP_ICONS[id].background, source.rotate ?? 0))
}

function withRotate(layer: IconLayer, rotate: number) {
    if (rotate === 0) {
        if (layer.rotate === undefined) return layer
        const next = { ...layer }
        delete next.rotate
        return next
    }
    if (layer.rotate === rotate) return layer
    return { ...layer, rotate }
}

function ensureIcon(id: AppIconId) {
    const existing = state.icons[id]
    if (existing) return existing
    const created: IconState = { layers: {} }
    state.icons[id] = created
    return created
}

function pruneIcon(id: AppIconId) {
    const icon = state.icons[id]
    if (!icon) return
    for (const key of Object.keys(icon.layers)) {
        const index = Number(key)
        const patch = icon.layers[index]
        if (patch && isEmptyPatch(patch)) delete icon.layers[index]
    }
    if (!icon.background && Object.keys(icon.layers).length === 0) delete state.icons[id]
}

function emitAppearance() {
    appearanceRev += 1
    if (silence === 0) emit()
}

function emit() {
    for (const listener of listeners) listener()
}
