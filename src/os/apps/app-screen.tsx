import type { AppIconId } from '../icons/types'
import PlaceholderApp from './placeholder/placeholder-app'
import { APPS } from './registry'

type AppScreenProps = {
    id: AppIconId
}

export default function AppScreen({ id }: AppScreenProps) {
    const Screen = APPS[id]
    return Screen ? <Screen /> : <PlaceholderApp id={id} />
}
