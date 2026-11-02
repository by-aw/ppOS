import { useId } from 'react'

const BODY_PATH =
    'M18.001 0C24.2274 4.69699e-05 29.3795 2.00457 33.0752 4.11133C36.9208 6.30359 36.8471 11.3563 33.6104 14.376L23.458 23.8477C20.3849 26.7145 15.6172 26.7143 12.5439 23.8477L2.3916 14.376C-0.845109 11.3564 -0.919639 6.30365 2.92578 4.11133C6.62154 2.0045 11.7743 0 18.001 0Z'

const SIGNAL_INSET = 2

const SIGNAL_PATHS = {
    1: 'M18.0015 16C20.5157 16 22.5421 16.8854 23.8848 17.7107C24.9576 18.3703 24.9365 19.8066 24.0036 20.6526L22.0318 22.4404C19.7449 24.514 16.258 24.514 13.9712 22.4404L11.9994 20.6526C11.0664 19.8066 11.0454 18.3703 12.1182 17.7107C13.4609 16.8854 15.4873 16 18.0015 16Z',
    2: 'M18.0015 8C22.5082 8 26.1406 9.58714 28.5474 11.0664C30.4704 12.2487 30.4326 14.8234 28.7603 16.3398L22.0318 22.4404C19.7449 24.514 16.258 24.514 13.9712 22.4404L7.2427 16.3398C5.57034 14.8234 5.53258 12.2487 7.45559 11.0664C9.86241 9.58714 13.4947 8 18.0015 8Z',
} as const

export type WifiSignalLevel = 0 | 1 | 2 | 3

type WifiSignalProps = {
    signal: WifiSignalLevel
    className?: string
}

function FullSignal() {
    const maskId = useId()

    return (
        <>
            <mask id={maskId}>
                <path d={BODY_PATH} fill="white" stroke="black" strokeWidth={SIGNAL_INSET * 2} />
            </mask>
            <path d={BODY_PATH} mask={`url(#${maskId})`} />
        </>
    )
}

export default function WifiSignal({ signal, className }: WifiSignalProps) {
    return (
        <svg
            width="36.0014"
            height="26"
            viewBox="0 0 36.0014 26"
            fill="currentColor"
            className={className}
            role="img"
            aria-label={`Wi-Fi signal ${signal} of 3`}
        >
            <path d={BODY_PATH} fillOpacity={0.3} />
            {signal === 3 && <FullSignal />}
            {(signal === 1 || signal === 2) && <path d={SIGNAL_PATHS[signal]} />}
        </svg>
    )
}
