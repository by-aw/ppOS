import { memo, useCallback, useMemo } from 'react'
import type { CalculatorAction } from './calculator'
import type { Circle, KeyLayer, KeySpec, TextLayer } from './keypad-layout'

const WELL_SPREAD = 2.22151

const circleStyle = ({ cx, cy, r }: Circle, spread: number) => ({
    left: cx - r - spread,
    top: cy - r - spread,
    width: (r + spread) * 2,
    height: (r + spread) * 2,
})

const textFonts: Record<TextLayer['font'], string> = {
    digit: 'font-clock text-[36.655px] not-supports-[text-box:trim-both_cap_alphabetic]:-translate-y-[0.16em]',
    clear: 'font-sans-flex text-[26px] not-supports-[text-box:trim-both_cap_alphabetic]:-translate-y-[0.124em]',
}

function Layer({ layer }: { layer: KeyLayer }) {
    if (layer.kind === 'image') {
        return (
            <img
                src={layer.src}
                alt=''
                draggable={false}
                className='pointer-events-none absolute max-w-none'
                style={{ left: layer.x, top: layer.y }}
            />
        )
    }
    return (
        <span
            aria-hidden
            className={`pointer-events-none absolute -translate-x-1/2 font-semibold whitespace-nowrap text-white leading-none [text-box:trim-both_cap_alphabetic] ${textFonts[layer.font]}`}
            style={{ left: layer.centerX, top: layer.y }}
        >
            {layer.text}
        </span>
    )
}

interface KeyProps {
    spec: KeySpec
    onPress: (action: CalculatorAction) => void
}

function Key({ spec, onPress }: KeyProps) {
    const handleClick = useCallback(() => onPress(spec.action), [onPress, spec.action])
    const { x, y, width, height, face } = spec

    const buttonStyle = useMemo(() => ({ left: x, top: y, width, height }), [x, y, width, height])
    const wellStyle = useMemo(() => circleStyle(face, WELL_SPREAD), [face])
    const shadeStyle = useMemo(() => circleStyle(face, 0), [face])
    const faceStyle = useMemo(() => ({ transformOrigin: `${face.cx}px ${face.cy}px` }), [face])

    return (
        <button
            type='button'
            aria-label={spec.label}
            onClick={handleClick}
            className='group absolute cursor-pointer touch-manipulation rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/60'
            style={buttonStyle}
        >
            <span aria-hidden className='pointer-events-none absolute rounded-full bg-black/41' style={wellStyle} />
            <span
                aria-hidden
                className='pointer-events-none absolute inset-0 transition-transform duration-150 ease-out will-change-transform group-active:transform-[translateY(0.75px)_scale(0.94)] group-active:duration-50'
                style={faceStyle}
            >
                {spec.layers.map((layer, index) => (
                    <Layer key={index} layer={layer} />
                ))}
                <span
                    className='absolute rounded-full bg-black/20 opacity-0 shadow-[inset_0_0_0_1px_black,inset_0_0_4.4px_rgb(0_0_0/0.7)] transition-opacity duration-150 ease-out will-change-[opacity] group-active:opacity-60 group-active:duration-50'
                    style={shadeStyle}
                />
            </span>
        </button>
    )
}

export default memo(Key)
