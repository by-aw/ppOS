import { useRef } from 'react'
import type { StatusbarTone } from './backdrop-tone'
import Battery from './battery'
import { useStatusbarTone } from './use-statusbar-tone'
import WifiSignal, { type WifiSignalLevel } from './wifi-signal'

const dotPlacement = [
    'col-span-2',
    'col-span-2',
    'col-span-2',
    'col-span-2 col-start-2',
    'col-span-2',
]

const toneClasses: Record<StatusbarTone, string> = {
    dark: 'text-primary mix-blend-multiply',
    light: 'text-white mix-blend-screen',
}

type StatusbarProps = {
    signal: 0 | 1 | 2 | 3 | 4 | 5
    wifiSignal: WifiSignalLevel
}

export default function Statusbar({ signal, wifiSignal }: StatusbarProps) {
    const ref = useRef<HTMLDivElement>(null)
    const tone = useStatusbarTone(ref)

    return (
        <div
            ref={ref}
            className={`relative z-10 flex items-center justify-center h-27.5 transition-colors duration-(--app-enter-duration) ease-app-enter ${toneClasses[tone]}`}
        >
            <div className='flex items-center gap-2 mr-3'>
                <div className="inline-grid grid-cols-[repeat(6,7px)] justify-items-center gap-y-0.5">

                    {dotPlacement.map((placement, index) => (
                        <div
                            key={index}
                            className={`${placement} size-3 rounded-full bg-current ${index < signal ? '' : 'opacity-30'}`}
                        />
                    ))}
                </div>
                <WifiSignal signal={wifiSignal} />
            </div>
            <div className='w-25 flex items-center justify-center mr-7'>
                <p className='text-center text-[30px] font-bold font-clock'>10:10</p>
            </div>
            <Battery />
        </div>
    )
}
