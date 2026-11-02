import { useRef, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { getDeviceSettings, setCamera } from './device-settings'

const DEGREES_PER_PIXEL = 0.4

interface DragOrigin {
    pointerId: number
    x: number
    y: number
    yaw: number
    pitch: number
}

export default function OrbitSurface() {
    const originRef = useRef<DragOrigin | null>(null)

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return
        const { yaw, pitch } = getDeviceSettings().camera
        originRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, yaw, pitch }
        event.currentTarget.setPointerCapture(event.pointerId)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const origin = originRef.current
        if (!origin || origin.pointerId !== event.pointerId) return
        setCamera({
            yaw: origin.yaw - (event.clientX - origin.x) * DEGREES_PER_PIXEL,
            pitch: origin.pitch + (event.clientY - origin.y) * DEGREES_PER_PIXEL,
        })
    }

    const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
        if (originRef.current?.pointerId === event.pointerId) originRef.current = null
    }

    return createPortal(
        <div
            className='fixed inset-0 cursor-grab touch-none active:cursor-grabbing'
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
        />,
        document.body,
    )
}
