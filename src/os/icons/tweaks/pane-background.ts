import type { FolderApi } from 'tweakpane'
import type { AppIconId } from '../types'
import { formatLinear, parseBackground } from './background'
import { resolveIcon, writeBackground } from './store'

type BackgroundTarget = {
    gradient: boolean
    angle: number
    from: string
    fromStop: number
    to: string
    toStop: number
    color: string
    raw: string
}

export function addBackgroundFolder(parent: FolderApi, iconId: AppIconId, rebuild: () => void, onEdit: (done: boolean) => void) {
    const folder = parent.addFolder({ title: 'Background', expanded: true })
    const target = backgroundTarget(resolveIcon(iconId).background)
    const parsed = parseBackground(resolveIcon(iconId).background)

    if (parsed.kind === 'raw') {
        folder.addBinding(target, 'raw', { label: 'CSS' }).on('change', () => {
            writeBackground(iconId, target.raw)
            onEdit(true)
        })
        return folder
    }

    folder.addBinding(target, 'gradient', { label: 'Gradient' }).on('change', () => {
        writeBackground(iconId, target.gradient ? gradientCss(target) : target.from)
        onEdit(true)
        rebuild()
    })

    if (parsed.kind === 'solid') {
        folder.addBinding(target, 'color', { label: 'Color' }).on('change', () => {
            target.from = target.color
            target.to = target.color
            writeBackground(iconId, target.color)
            onEdit(true)
        })
        return folder
    }

    const commit = (done: boolean) => {
        writeBackground(iconId, gradientCss(target))
        onEdit(done)
    }
    folder.addBinding(target, 'angle', { label: 'Angle', min: -360, max: 360, step: 0.1 }).on('change', (event) => commit(event.last))
    folder.addBinding(target, 'from', { label: 'Start' }).on('change', (event) => {
        target.color = target.from
        commit(event.last)
    })
    folder.addBinding(target, 'fromStop', { label: 'Start %', min: -100, max: 200, step: 0.1 }).on('change', (event) => commit(event.last))
    folder.addBinding(target, 'to', { label: 'End' }).on('change', (event) => commit(event.last))
    folder.addBinding(target, 'toStop', { label: 'End %', min: -100, max: 200, step: 0.1 }).on('change', (event) => commit(event.last))
    return folder
}

function backgroundTarget(background: string): BackgroundTarget {
    const parsed = parseBackground(background)
    if (parsed.kind === 'linear') {
        return {
            gradient: true,
            angle: parsed.angle,
            from: parsed.from,
            fromStop: parsed.fromStop,
            to: parsed.to,
            toStop: parsed.toStop,
            color: parsed.from,
            raw: background,
        }
    }
    const color = parsed.kind === 'solid' ? parsed.color : '#000000'
    return {
        gradient: false,
        angle: 180,
        from: color,
        fromStop: 0,
        to: color,
        toStop: 100,
        color,
        raw: background,
    }
}

function gradientCss(target: BackgroundTarget) {
    return formatLinear(target.angle, target.from, target.fromStop, target.to, target.toStop)
}
