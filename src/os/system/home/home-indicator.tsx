type HomeIndicatorProps = {
    onPress: () => void
}

export default function HomeIndicator({ onPress }: HomeIndicatorProps) {
    return (
        <button
            type='button'
            aria-label='Go home'
            onClick={onPress}
            className='absolute bottom-3 left-1/2 z-10 flex h-8 w-55 -translate-x-1/2 cursor-pointer items-center'
        >
            <span className='h-2.5 w-full rounded-full bg-black/40' />
        </button>
    )
}
