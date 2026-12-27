import type { FolderApi } from 'tweakpane'
import type { AppIconId, IconBlend, IconLayer, ShellId } from '../types'
import { highlightOffset, isHighlightLinked, isLayerShared, moveLayer, resolveIcon, setHighlightLink, setLayerShared, writeLayerField } from './store'

const BLENDS: Record<string, IconBlend> = {
    Normal: 'normal',
    'Plus lighter': 'plus-lighter',
    Screen: 'screen',
    Overlay: 'overlay',
    'Soft light': 'soft-light',
}

const SHELL_TITLES: Record<ShellId, string> = {
    gloss: 'Gloss',
    highlight: 'Highlight',
    rimMono: 'Rim mono',
    rimVivid: 'Rim vivid',
    dialShadow: 'Dial shadow',
    dialRing: 'Dial ring',
    sheen: 'Sheen',
}

type LayerTarget = {
    shared: boolean
    link: boolean
    visible: boolean
    opacity: number
    blend: IconBlend
    x: number
    y: number
    scale: number
    rotate: number
    blur: number
    brightness: number
    saturate: number
    hue: number
}

type LayerRow = {
    index: number
    name: string
    position: number
    shell?: ShellId
    folder: FolderApi
    target: LayerTarget
}

export function addLayerFolders(parent: FolderApi, iconId: AppIconId, refresh: () => void) {
    const folder = parent.addFolder({ title: 'Layers', expanded: true })
    const appearance = resolveIcon(iconId)
    const names = layerNames(appearance.layers)
    const rows: LayerRow[] = []

    appearance.layers.forEach((layer, index) => {
        const name = names[index] ?? 'Layer'
        const target = readTarget(layer, isLayerShared(iconId, index), isHighlightLinked(iconId, index))
        const position = layer.order ?? index
        const layerFolder = folder.addFolder({ title: layerTitle(name, target, position), expanded: false })
        const row: LayerRow = { index, name, position, shell: layer.shell, folder: layerFolder, target }
        rows.push(row)
        bindLayer(iconId, row, rows, refresh)
    })

    return {
        folder,
        sync() {
            const layers = resolveIcon(iconId).layers
            let changed = false
            for (const row of rows) {
                if (row.shell !== 'highlight') continue
                const rotate = layers[row.index]?.rotate ?? 0
                const link = isHighlightLinked(iconId, row.index)
                if (row.target.rotate !== rotate || row.target.link !== link) {
                    row.target.rotate = rotate
                    row.target.link = link
                    changed = true
                }
            }
            return changed
        },
    }
}

function bindLayer(iconId: AppIconId, row: LayerRow, rows: LayerRow[], refresh: () => void) {
    const { folder, target, index, shell } = row
    const sharedWrite = () => Boolean(shell) && target.shared

    if (shell) {
        folder.addBinding(target, 'shared', { label: 'All icons' }).on('change', () => {
            setLayerShared(iconId, index, target.shared)
            const resolved = resolveIcon(iconId).layers[index]
            if (resolved) Object.assign(target, readTarget(resolved, target.shared, isHighlightLinked(iconId, index)))
            folder.title = layerTitle(row.name, target, row.position)
            refresh()
        })
    }

    if (shell === 'highlight') {
        folder.addBinding(target, 'link', { label: 'Link angle' }).on('change', () => {
            setHighlightLink(iconId, index, target.link, sharedWrite())
            const resolved = resolveIcon(iconId).layers[index]
            target.rotate = resolved?.rotate ?? 0
            refresh()
        })
        folder.addBinding(target, 'rotate', { label: 'Angle', min: -180, max: 180, step: 0.1 }).on('change', (event) => {
            const stored = target.link ? highlightOffset(iconId, event.value) : event.value
            writeLayerField(iconId, index, 'rotate', stored, sharedWrite())
            target.rotate = event.value
            if (event.last && mirrorField(row, rows, 'rotate')) refresh()
        })
    }

    const publish = (key: string, done: boolean) => {
        if (key === 'visible') writeLayerField(iconId, index, 'hidden', !target.visible, sharedWrite())
        else if (isVisualKey(key)) writeLayerField(iconId, index, key, target[key], sharedWrite())
        const mirrored = mirrorField(row, rows, key)
        folder.title = layerTitle(row.name, target, row.position)
        if (done && mirrored) refresh()
    }

    const changed = (event: { last: boolean; target: { key: string } }) => publish(event.target.key, event.last)

    folder.addBinding(target, 'visible', { label: 'Visible' }).on('change', changed)
    folder.addBinding(target, 'opacity', { label: 'Opacity', min: 0, max: 1, step: 0.01 }).on('change', changed)
    folder.addBinding(target, 'blend', { label: 'Blend', options: BLENDS }).on('change', changed)

    const transform = folder.addFolder({ title: 'Transform', expanded: false })
    transform.addBinding(target, 'x', { label: 'X', min: -50, max: 50, step: 0.1 }).on('change', changed)
    transform.addBinding(target, 'y', { label: 'Y', min: -50, max: 50, step: 0.1 }).on('change', changed)
    transform.addBinding(target, 'scale', { label: 'Scale', min: 0.2, max: 3, step: 0.01 }).on('change', changed)
    if (shell !== 'highlight') {
        transform.addBinding(target, 'rotate', { label: 'Rotate', min: -180, max: 180, step: 0.1 }).on('change', changed)
    }

    const filter = folder.addFolder({ title: 'Filter', expanded: false })
    filter.addBinding(target, 'blur', { label: 'Blur', min: 0, max: 40, step: 0.1 }).on('change', changed)
    filter.addBinding(target, 'brightness', { label: 'Brightness', min: 0, max: 3, step: 0.01 }).on('change', changed)
    filter.addBinding(target, 'saturate', { label: 'Saturate', min: 0, max: 3, step: 0.01 }).on('change', changed)
    filter.addBinding(target, 'hue', { label: 'Hue', min: -180, max: 180, step: 1 }).on('change', changed)

    const stack = folder.addFolder({ title: 'Stack', expanded: false })
    stack.addButton({ title: 'Forward' }).on('click', () => {
        moveLayer(iconId, index, 1)
        syncPositions(iconId, rows)
    })
    stack.addButton({ title: 'Back' }).on('click', () => {
        moveLayer(iconId, index, -1)
        syncPositions(iconId, rows)
    })
}

function syncPositions(iconId: AppIconId, rows: LayerRow[]) {
    const layers = resolveIcon(iconId).layers
    for (const row of rows) {
        row.position = layers[row.index]?.order ?? row.index
        row.folder.title = layerTitle(row.name, row.target, row.position)
    }
}

const VISUAL_KEYS = ['opacity', 'blend', 'x', 'y', 'scale', 'rotate', 'blur', 'brightness', 'saturate', 'hue'] as const

function isVisualKey(key: string): key is (typeof VISUAL_KEYS)[number] {
    return (VISUAL_KEYS as readonly string[]).includes(key)
}

function mirrorField(source: LayerRow, rows: LayerRow[], key: string) {
    if (!source.shell || !source.target.shared || !isMirrorKey(key)) return false
    let copied = false
    for (const row of rows) {
        if (row.index === source.index || row.shell !== source.shell || !row.target.shared) continue
        copyTargetKey(row.target, source.target, key)
        row.folder.title = layerTitle(row.name, row.target, row.position)
        copied = true
    }
    return copied
}

function isMirrorKey(key: string): key is 'visible' | (typeof VISUAL_KEYS)[number] {
    return key === 'visible' || isVisualKey(key)
}

function copyTargetKey<K extends 'visible' | (typeof VISUAL_KEYS)[number]>(to: LayerTarget, from: LayerTarget, key: K) {
    to[key] = from[key]
}

function readTarget(layer: IconLayer, shared: boolean, link: boolean): LayerTarget {
    return {
        shared,
        link,
        visible: !layer.hidden,
        opacity: layer.opacity ?? 1,
        blend: layer.blend,
        x: layer.x ?? 0,
        y: layer.y ?? 0,
        scale: layer.scale ?? 1,
        rotate: layer.rotate ?? 0,
        blur: layer.blur ?? 0,
        brightness: layer.brightness ?? 1,
        saturate: layer.saturate ?? 1,
        hue: layer.hue ?? 0,
    }
}

function layerTitle(name: string, target: LayerTarget, position: number) {
    const detail = target.visible ? `${Math.round(target.opacity * 100)}%` : 'hidden'
    return `${name} · ${detail} · ${position + 1}`
}

function layerNames(layers: readonly IconLayer[]) {
    const titles = layers.map((layer) => (layer.shell ? SHELL_TITLES[layer.shell] : assetTitle(layer.src)))
    const counts = new Map<string, number>()
    for (const title of titles) counts.set(title, (counts.get(title) ?? 0) + 1)
    const seen = new Map<string, number>()
    return titles.map((title) => {
        if ((counts.get(title) ?? 0) < 2) return title
        const next = (seen.get(title) ?? 0) + 1
        seen.set(title, next)
        return `${title} ${next}`
    })
}

function assetTitle(src: string) {
    const file = decodeURIComponent(src.split('?')[0]?.split('/').pop() ?? 'layer')
    const stem = file.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ')
    return stem.replace(/\b[a-z]/g, (char) => char.toUpperCase())
}
