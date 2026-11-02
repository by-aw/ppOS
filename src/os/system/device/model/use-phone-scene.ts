import { useEffect, type RefObject } from 'react'
import { createPhoneScene } from './phone-scene'

export function usePhoneScene(
    canvasRef: RefObject<HTMLCanvasElement | null>,
    surfaceRef: RefObject<HTMLElement | null>,
    onReadyChange: (ready: boolean) => void,
) {
    useEffect(() => {
        const canvas = canvasRef.current
        const surface = surfaceRef.current
        if (!canvas || !surface) return

        const dispose = createPhoneScene({ canvas, surface, onReady: () => onReadyChange(true) })
        return () => {
            dispose()
            onReadyChange(false)
        }
    }, [canvasRef, surfaceRef, onReadyChange])
}
