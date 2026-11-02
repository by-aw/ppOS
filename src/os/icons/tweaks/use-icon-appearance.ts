import { useSyncExternalStore } from 'react'
import { APP_ICONS } from '../registry'
import type { AppIconId } from '../types'
import { getIconOverlay, setSelectedIcon, subscribe, type IconAppearance } from './store'

export function useIconAppearance(id: AppIconId): IconAppearance {
    const overlay = useSyncExternalStore(subscribe, () => overlaySnapshot(id), () => null)
    return overlay ?? APP_ICONS[id]
}

export function selectIcon(id: AppIconId) {
    if (!import.meta.env.DEV) return
    setSelectedIcon(id)
}

function overlaySnapshot(id: AppIconId): IconAppearance | null {
    if (!import.meta.env.DEV) return null
    return getIconOverlay(id)
}
