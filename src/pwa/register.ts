import { BUILD_ID } from './build'

const SEEN_BUILD = 'ppos-build'
const UPDATE_INTERVAL = 60_000

export function takeUpdateNotice() {
  try {
    const seen = localStorage.getItem(SEEN_BUILD)
    localStorage.setItem(SEEN_BUILD, BUILD_ID)
    return seen !== null && seen !== BUILD_ID
  } catch {
    return false
  }
}

export function registerAppUpdates() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  const hadController = navigator.serviceWorker.controller !== null
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    reloading = true
    location.reload()
  })

  void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((registration) => {
    const check = () => {
      void registration.update()
    }
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') check()
    })
    window.setInterval(check, UPDATE_INTERVAL)
  }).catch(() => undefined)
}
