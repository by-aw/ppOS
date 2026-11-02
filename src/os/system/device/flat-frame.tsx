import { FRAME_INSET } from './dimensions'
import deviceFrame from '/device-frame-v2.png'

const FRAME_STYLE = {
    top: -FRAME_INSET.top,
    right: -FRAME_INSET.right,
    bottom: -FRAME_INSET.bottom,
    left: -FRAME_INSET.left,
}

export default function FlatFrame() {
    return (
        <div className='absolute' style={FRAME_STYLE}>
            <img src={deviceFrame} className='size-full' draggable={false} />
        </div>
    )
}
