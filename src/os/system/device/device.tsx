import { useSmoothCorners } from '@lisse/react'
import { lazy, Suspense, useRef, useState, type ReactNode } from 'react'
import { useFrameMode } from './device-settings'
import { SCREEN_CORNER_RADIUS } from './dimensions'
import FlatFrame from './flat-frame'
import OrbitSurface from './orbit-surface'
import { SCREEN_SIZE } from './stage-layout'

const ModelFrame = lazy(() => import('./model/model-frame'))

const SCREEN_CORNERS = { radius: SCREEN_CORNER_RADIUS, smoothing: 0.6 }

type DeviceProps = {
    framed: boolean
    children: ReactNode
}

export default function Device({ framed, children }: DeviceProps) {
    const surfaceRef = useRef<HTMLDivElement>(null)
    const screenRef = useRef<HTMLDivElement>(null)
    const [modelReady, setModelReady] = useState(false)
    const model = useFrameMode() === '3d' && framed
    const orbiting = model && modelReady
    useSmoothCorners(screenRef, SCREEN_CORNERS)

    return (
        <div style={SCREEN_SIZE} className='relative'>
            {orbiting ? <OrbitSurface /> : null}
            {framed && !orbiting ? <FlatFrame /> : null}
            <div ref={surfaceRef} className='pointer-events-auto absolute inset-0'>
                <div ref={screenRef} className='absolute inset-0 border-1 border-black bg-black'>
                    {children}
                </div>
            </div>
            {model ? (
                <Suspense fallback={null}>
                    <ModelFrame surfaceRef={surfaceRef} onReadyChange={setModelReady} />
                </Suspense>
            ) : null}
        </div>
    )
}
