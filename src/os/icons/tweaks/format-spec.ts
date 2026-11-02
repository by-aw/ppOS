import { SHELL } from '../shell'
import type { AppIconId, IconLayer } from '../types'
import { resolveIcon } from './store'

export function formatIconSpec(id: AppIconId) {
    const { background, layers } = resolveIcon(id)
    const body = layers.map((layer, index) => `    ${formatLayer(layer, index)},`).join('\n')
    return `background: '${escapeText(background)}',\nlayers: [\n${body}\n],`
}

function formatLayer(layer: IconLayer, index: number) {
    const extras = extraFields(layer, index)
    if (layer.shell) {
        const overrides = shellOverrides(SHELL[layer.shell], layer, extras)
        if (overrides.length === 0) return `SHELL.${layer.shell}`
        return `{ ...SHELL.${layer.shell}, ${overrides.join(', ')} }`
    }

    const call = artCall(layer)
    if (extras.length === 0) return call
    return `{ ...${call}, ${extras.join(', ')} }`
}

function shellOverrides(base: IconLayer, layer: IconLayer, extras: string[]) {
    const overrides: string[] = []
    if (layer.blend !== base.blend) overrides.push(`blend: '${layer.blend}'`)
    if ((layer.opacity ?? 1) !== (base.opacity ?? 1)) overrides.push(`opacity: ${num(layer.opacity ?? 1)}`)
    overrides.push(...extras)
    return overrides
}

function artCall(layer: IconLayer) {
    const name = bindingName(layer.src)
    const opacity = layer.opacity
    if (opacity !== undefined && opacity !== 1) return `art(${name}, '${layer.blend}', ${num(opacity)})`
    if (layer.blend !== 'normal') return `art(${name}, '${layer.blend}')`
    return `art(${name})`
}

function extraFields(layer: IconLayer, index: number) {
    const fields: string[] = []
    if (layer.hover) fields.push(`hover: '${layer.hover}'`)
    if (layer.hidden) fields.push('hidden: true')
    if (layer.order !== undefined && layer.order !== index) fields.push(`order: ${layer.order}`)
    if (layer.x) fields.push(`x: ${num(layer.x)}`)
    if (layer.y) fields.push(`y: ${num(layer.y)}`)
    if (layer.scale !== undefined && layer.scale !== 1) fields.push(`scale: ${num(layer.scale)}`)
    if (layer.rotate) fields.push(`rotate: ${num(layer.rotate)}`)
    if (layer.blur) fields.push(`blur: ${num(layer.blur)}`)
    if (layer.brightness !== undefined && layer.brightness !== 1) fields.push(`brightness: ${num(layer.brightness)}`)
    if (layer.saturate !== undefined && layer.saturate !== 1) fields.push(`saturate: ${num(layer.saturate)}`)
    if (layer.hue) fields.push(`hue: ${num(layer.hue)}`)
    return fields
}

function bindingName(src: string) {
    const file = decodeURIComponent(src.split('?')[0]?.split('/').pop() ?? 'asset')
    const name = file.replace(/\.[a-z0-9]+$/i, '').replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase())
    return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(name) ? name : 'asset'
}

function num(value: number) {
    const rounded = Math.round(value * 1000) / 1000
    return Object.is(rounded, -0) ? '0' : String(rounded)
}

function escapeText(value: string) {
    return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}
