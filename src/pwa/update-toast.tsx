import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { takeUpdateNotice } from './register'
import './update-toast.css'

const DISMISS_MS = 2800

export default function UpdateToast() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!takeUpdateNotice()) return
    setOpen(true)
    const id = window.setTimeout(() => setOpen(false), DISMISS_MS)
    return () => window.clearTimeout(id)
  }, [])

  if (!open) return null

  return createPortal(
    <p className="pwa-update" role="status">Updated</p>,
    document.body,
  )
}
