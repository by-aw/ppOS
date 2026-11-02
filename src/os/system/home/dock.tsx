import Surface from '../../ui/surface/surface'
import { DOCK_MATERIAL } from '../../ui/surface/materials'
import searchIcon from '/icons/dock/search-glyph.svg'

export default function Dock() {
    return (
        <nav data-launch-item className='absolute bottom-7 left-59.75'>
            <Surface material={DOCK_MATERIAL} className='h-14.25 w-28.25'>
                <img src={searchIcon} alt='Search' draggable={false} className='-scale-x-100 mix-blend-plus-lighter' />
            </Surface>
        </nav>
    )
}
