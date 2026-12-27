import { lazy, Suspense, useRef, type ComponentType } from 'react'
import { useMediaQuery } from './lib/use-media-query'
import UpdateToast from './pwa/update-toast'
import AppScreen from './os/apps/app-screen'
import Device from './os/system/device/device'
import ScaledStage from './os/system/device/scaled-stage'
import { DESKTOP_QUERY, FRAMED_FIT, SCREEN_SIZE } from './os/system/device/stage-layout'
import HomeIndicator from './os/system/home/home-indicator'
import HomeScreen from './os/system/home/home-screen'
import AppLayer from './os/system/home/launch/app-layer'
import { useAppLaunch } from './os/system/home/launch/use-app-launch'
import { useEnterStyle } from './os/system/home/launch/use-enter-style'
import { useHomeGesture } from './os/system/home/launch/use-home-gesture'
import Statusbar from './os/system/status/statusbar'

const DevTweaks: ComponentType | null = import.meta.env.DEV
  ? lazy(() => import('./os/dev-tweaks'))
  : null

function App() {
  const { state, launch, reveal, settle, close, finishClose } = useAppLaunch()
  const enterStyle = useEnterStyle()
  const homeRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const gesture = useHomeGesture({
    cardRef,
    homeRef,
    enabled: state.app !== null && state.phase !== 'closing',
    settled: state.app !== null && state.phase === 'open',
    origin: state.app ? state.origin : null,
    onCommit: close,
    onTap: close,
    onClaim: settle,
  })
  const closing = state.app && state.phase === 'closing' ? state : null
  const isDesktop = useMediaQuery(DESKTOP_QUERY)

  return (
    <ScaledStage
      fit={isDesktop ? FRAMED_FIT : SCREEN_SIZE}
      stage={SCREEN_SIZE}
      maxScale={isDesktop ? 1 : Infinity}
      className={isDesktop ? 'pointer-events-none relative z-10' : 'bg-black'}
      style={enterStyle}
    >
      <UpdateToast />
      <Device framed={isDesktop}>
        <Statusbar signal={2} wifiSignal={2} />
        <HomeScreen
          rootRef={homeRef}
          covered={state.app !== null}
          suspendFov={state.app !== null && state.phase === 'open'}
          returnIcon={closing ? closing.app : null}
          returnOrigin={closing ? closing.origin : null}
          onLaunch={launch}
          onLaunched={reveal}
        />
        {state.app ? (
          <AppLayer
            cardRef={cardRef}
            homeRef={homeRef}
            icon={state.app}
            phase={state.phase}
            origin={state.origin}
            startTime={state.startTime}
            onEntered={settle}
            onClosed={finishClose}
          >
            <AppScreen id={state.app} />
          </AppLayer>
        ) : null}
        {state.app && state.phase !== 'closing' ? (
          <HomeIndicator revealOnHover={isDesktop} pressed={gesture.pressed} onPointerDown={gesture.onPointerDown} onKeyDown={gesture.onKeyDown} />
        ) : null}
      </Device>
      {DevTweaks && isDesktop ? (
        <Suspense fallback={null}>
          <DevTweaks />
        </Suspense>
      ) : null}
    </ScaledStage>
  )
}

export default App
