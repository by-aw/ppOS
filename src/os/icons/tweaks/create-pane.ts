import { Pane, type ButtonApi, type FolderApi } from 'tweakpane'
import { placePane } from '../../../lib/place-pane'
import { APP_ICONS } from '../registry'
import type { AppIconId } from '../types'
import { formatIconSpec } from './format-spec'
import { addBackgroundFolder } from './pane-background'
import { addLayerFolders } from './pane-layers'
import { getEditAll, getSelectedIcon, resetIcon, resetShared, setEditAll, setSelectedIcon, subscribe } from './store'

export function createIconPane() {
    const pane = new Pane({ title: 'Icons', expanded: true })
    placePane(pane, 'right')

    const params: { icon: AppIconId; all: boolean } = { icon: getSelectedIcon(), all: getEditAll() }
    const folders: FolderApi[] = []
    let copyTimer = 0
    let rebuilding = false
    let syncLayers = () => false

    const rebuild = () => {
        rebuilding = true
        for (const folder of folders) folder.dispose()
        folders.length = 0
        folders.push(addBackgroundFolder(pane, params.icon, () => queueRebuild(), (done) => {
            if (done && syncLayers()) pane.refresh()
        }))
        const layers = addLayerFolders(pane, params.icon, () => pane.refresh())
        syncLayers = layers.sync
        folders.push(layers.folder)
        rebuilding = false
    }

    const queueRebuild = () => {
        if (rebuilding) return
        queueMicrotask(rebuild)
    }

    let resetButton: ButtonApi
    pane.addBinding(params, 'all', { label: 'All icons' }).on('change', (event) => {
        setEditAll(event.value)
        resetButton.title = resetTitle(event.value)
    })

    pane.addBinding(params, 'icon', { label: 'Icon', options: iconOptions() }).on('change', (event) => {
        if (event.value === getSelectedIcon()) return
        setSelectedIcon(event.value)
        rebuild()
    })

    const copyButton = pane.addButton({ title: 'Copy spec' })
    copyButton.on('click', () => {
        void navigator.clipboard.writeText(formatIconSpec(params.icon)).then(
            () => {
                copyButton.title = 'Copied'
                window.clearTimeout(copyTimer)
                copyTimer = window.setTimeout(() => {
                    copyButton.title = 'Copy spec'
                }, 1200)
            },
            () => {
                copyButton.title = 'Copy failed'
            },
        )
    })

    resetButton = pane.addButton({ title: resetTitle(params.all) })
    resetButton.on('click', () => {
        resetIcon(params.icon)
        rebuild()
    })
    pane.addButton({ title: 'Reset shared' }).on('click', () => {
        resetShared()
        rebuild()
    })
    pane.addBlade({ view: 'separator' })

    rebuild()

    const unsubscribe = subscribe(() => {
        if (getSelectedIcon() === params.icon) return
        params.icon = getSelectedIcon()
        pane.refresh()
        rebuild()
    })

    return () => {
        window.clearTimeout(copyTimer)
        unsubscribe()
        pane.dispose()
    }
}

function resetTitle(all: boolean) {
    return all ? 'Reset icons' : 'Reset icon'
}

function iconOptions() {
    const options: Record<string, AppIconId> = {}
    for (const spec of Object.values(APP_ICONS)) options[spec.label] = spec.id
    return options
}