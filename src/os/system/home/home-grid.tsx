import { useRef, useState, type PointerEvent } from 'react'
import { cn } from '../../../lib/cn'
import AppIcon from '../../icons/app-icon'
import type { AppIconId } from '../../icons/types'
import { HOME_GRID } from './home-layout'
import { REST_ICON_MOTION, layoutCenter, layoutMotion, type IconMotion } from './icon-motion'

const MOUSE_POINTER = 'mouse'

type HomeGridProps = {
    onOpen: (id: AppIconId) => void
}

export default function HomeGrid({ onOpen }: HomeGridProps) {
    const gridRef = useRef<HTMLDivElement>(null)
    const motionsRef = useRef<Record<string, IconMotion>>({})
    const [motions, setMotions] = useState<Record<string, IconMotion>>({})

    function track(event: PointerEvent<HTMLDivElement>) {
        const grid = gridRef.current
        if (!grid || event.pointerType !== MOUSE_POINTER) return
        const places = [...grid.querySelectorAll<HTMLElement>('[data-icon]')].flatMap((node) => {
            const id = node.dataset.icon
            if (!id) return []
            const center = layoutCenter(node, motionsRef.current[id] ?? REST_ICON_MOTION)
            return [{ id, ...center }]
        })
        const next = layoutMotion(places, { x: event.clientX, y: event.clientY })
        motionsRef.current = next.motions
        setMotions(next.motions)
    }

    function leave() {
        const rest: Record<string, IconMotion> = {}
        for (const id of Object.keys(motionsRef.current)) rest[id] = REST_ICON_MOTION
        motionsRef.current = rest
        setMotions(rest)
    }

    return (
        <div ref={gridRef} className='flex flex-col h-full gap-1.5' onPointerMove={track} onPointerLeave={leave}>
            {HOME_GRID.map((row, rowIndex) => (
                <div key={rowIndex} className={cn('flex items-center gap-2.25 h-max', rowIndex % 2 === 0 ? 'px-5.5' : 'px-[88px]')}>
                    {row.map((id) => (
                        <AppIcon
                            key={id}
                            id={id}
                            className='size-[130px]'
                            motion={motions[id] ?? REST_ICON_MOTION}
                            onOpen={onOpen}
                        />
                    ))}
                </div>
            ))}
        </div>
    )
}
