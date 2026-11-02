import { memo } from 'react'
import appIcon from './assets/keys/app.svg'
import type { CalculatorAction } from './calculator'
import Key from './key'
import { keys } from './keypad-layout'

interface KeypadProps {
    onPress: (action: CalculatorAction) => void
}

function Keypad({ onPress }: KeypadProps) {
    return (
        <>
            {keys.map((spec) => (
                <Key key={spec.id} spec={spec} onPress={onPress} />
            ))}
            <img
                src={appIcon}
                alt=''
                draggable={false}
                className='pointer-events-none absolute top-[600.601px] left-[25.172px] max-w-none'
            />
        </>
    )
}

export default memo(Keypad)
