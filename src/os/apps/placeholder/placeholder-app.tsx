import { APP_ICONS } from '../../icons/registry'
import AppIcon from '../../icons/app-icon'
import type { AppIconId } from '../../icons/types'

type PlaceholderAppProps = {
    id: AppIconId
}

export default function PlaceholderApp({ id }: PlaceholderAppProps) {
    return (
        <div className='absolute inset-0 flex flex-col items-center justify-center gap-6 bg-neutral-100'>
            <AppIcon id={id} className='size-[160px]' />
            <p className='text-[40px] font-semibold text-neutral-900'>{APP_ICONS[id].label}</p>
        </div>
    )
}
