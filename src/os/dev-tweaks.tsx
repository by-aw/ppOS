import { useEffect } from 'react'
import { createMessagesPane } from './apps/messages/tweaks/create-messages-pane'
import { createIconPane } from './icons/tweaks/create-pane'
import { createDevicePane } from './system/device/tweaks/create-device-pane'
import { createLaunchPane } from './system/home/launch/create-launch-pane'

export default function DevTweaks() {
    useEffect(() => {
        const disposeIcons = createIconPane()
        const disposeDevice = createDevicePane()
        const disposeLaunch = createLaunchPane()
        const disposeMessages = createMessagesPane()
        return () => {
            disposeIcons()
            disposeDevice()
            disposeLaunch()
            disposeMessages()
        }
    }, [])
    return null
}
