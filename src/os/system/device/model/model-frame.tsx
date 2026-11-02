import { useRef, type RefObject } from 'react'
import { FRAME_BLEED, SCREEN_HEIGHT, SCREEN_WIDTH } from '../dimensions'
import { usePhoneScene } from './use-phone-scene'

interface ModelFrameProps {
    surfaceRef: RefObject<HTMLElement | null>
    onReadyChange: (ready: boolean) => void
}

const CANVAS_STYLE = {
    top: -FRAME_BLEED,
    left: -FRAME_BLEED,
    width: SCREEN_WIDTH + FRAME_BLEED * 2,
    height: SCREEN_HEIGHT + FRAME_BLEED * 2,
}

export default function ModelFrame({ surfaceRef, onReadyChange }: ModelFrameProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    usePhoneScene(canvasRef, surfaceRef, onReadyChange)
    return <canvas ref={canvasRef} style={CANVAS_STYLE} className='pointer-events-none absolute' />
}
