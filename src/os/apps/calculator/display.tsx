import { fitDisplay } from './display-fit'

const MAIN_SIZE = { max: 100, min: 48 } as const
const PREVIOUS_SIZE = { max: 40, min: 24 } as const

interface DisplayLineProps {
    text: string
    size: { max: number; min: number }
    className: string
}

function DisplayLine({ text, size, className }: DisplayLineProps) {
    const { fontSize, overflowing } = fitDisplay(text, size.max, size.min)
    return (
        <span
            className={`absolute left-[56.5px] flex w-[284px] items-center overflow-hidden font-neuebit leading-[0.71] font-bold whitespace-nowrap uppercase ${overflowing ? 'justify-end' : 'justify-start'} ${className}`}
            style={{ fontSize }}
        >
            {text}
        </span>
    )
}

interface DisplayProps {
    expression: string
    previous: string | null
}

export default function Display({ expression, previous }: DisplayProps) {
    return (
        <output aria-live='polite'>
            {previous && <DisplayLine text={previous} size={PREVIOUS_SIZE} className='top-[176px] h-[36px] text-[#1f3300]/50' />}
            <DisplayLine text={expression} size={MAIN_SIZE} className='top-[215.31px] h-[71px] text-[#1f3300]' />
        </output>
    )
}
