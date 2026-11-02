import { SCREEN_WIDTH } from '../../system/device/dimensions'
import keypadSurface from './assets/screen/keypad-surface.svg'
import Display from './display'
import Keypad from './keypad'
import { useCalculator } from './use-calculator'

const ARTBOARD_WIDTH = 397
const ARTBOARD_HEIGHT = 714

const ARTBOARD_STYLE = {
    width: ARTBOARD_WIDTH,
    height: ARTBOARD_HEIGHT,
    transform: `scale(${SCREEN_WIDTH / ARTBOARD_WIDTH})`,
}

export default function CalculatorApp() {
    const { expression, previous, dispatch } = useCalculator()

    return (
        <div className='absolute inset-0 overflow-hidden bg-[#d5e5da]'>
            <div className='absolute top-0 left-0 origin-top-left' style={ARTBOARD_STYLE}>
                <img
                    src={keypadSurface}
                    alt=''
                    draggable={false}
                    className='pointer-events-none absolute top-[-141.1px] left-[-0.5px] max-w-none'
                />
                <Keypad onPress={dispatch} />
                <Display expression={expression} previous={previous} />
            </div>
        </div>
    )
}
