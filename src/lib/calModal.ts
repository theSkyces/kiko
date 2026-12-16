import type { BookedAppointment } from '../types'

interface CalApi {
  (cmd: string, ...args: unknown[]): void
  ns?: Record<string, CalApi>
  q?: unknown[][]
  loaded?: boolean
}

declare global {
  interface Window {
    Cal?: CalApi
  }
}

let modalInitialized = false
let latestOnBookingSuccess: ((booking: BookedAppointment) => void) | null = null
let latestGetFallbackTitle: (() => string) | null = null

function initCalBootstrap() {
  if (window.Cal) return

  const C = window as unknown as {
    Cal?: CalApi
    document: Document
  }
  const A = 'https://app.cal.com/embed/embed.js'
  const L = 'init'

  const p = (a: { q?: unknown[][] }, ar: unknown) => {
    a.q = a.q || []
    a.q.push(ar as unknown[])
  }

  const d = C.document
  C.Cal =
    C.Cal ||
    (function (...args: unknown[]) {
      const cal = C.Cal!
      if (!cal.loaded) {
        cal.ns = {}
        cal.q = cal.q || []
        const script = d.createElement('script')
        script.src = A
        script.async = true
        d.head.appendChild(script)
        cal.loaded = true
      }
      if (args[0] === L) {
        const api = ((...subArgs: unknown[]) => {
          p(api, subArgs)
        }) as CalApi
        const namespace = args[1]
        api.q = api.q || []
        if (typeof namespace === 'string') {
          cal.ns = cal.ns || {}
          cal.ns[namespace] = cal.ns[namespace] || api
          p(cal.ns[namespace], args)
          p(cal, ['initNamespace', namespace])
        } else {
          p(cal, args)
        }
        return
      }
      p(cal, args)
    } as CalApi)
}

export function initCalModal(
  onBookingSuccess: (booking: BookedAppointment) => void,
  getFallbackTitle: () => string,
) {
  latestOnBookingSuccess = onBookingSuccess
  latestGetFallbackTitle = getFallbackTitle

  if (modalInitialized) return
  modalInitialized = true

  initCalBootstrap()
  const cal = window.Cal
  if (!cal) return

  cal('init', { origin: 'https://cal.com' })

  cal('ui', {
    theme: 'dark',
    cssVarsPerTheme: {
      dark: {
        'cal-brand': '#fafafa',
      },
    },
    hideEventTypeDetails: false,
    layout: 'month_view',
  })

  const handleSuccess = (event: unknown) => {
    const detail = (event as { detail?: { data?: Record<string, unknown> } })?.detail
    const data = detail?.data ?? {}
    latestOnBookingSuccess?.({
      uid: typeof data.uid === 'string' ? data.uid : undefined,
      title:
        typeof data.title === 'string' && data.title.trim()
          ? data.title
          : latestGetFallbackTitle?.() || 'Termin šišanja',
      startTime:
        typeof data.startTime === 'string'
          ? data.startTime
          : typeof data.date === 'string'
            ? data.date
            : undefined,
      endTime: typeof data.endTime === 'string' ? data.endTime : undefined,
      isPreview: false,
    })
  }

  cal('on', { action: 'bookingSuccessfulV2', callback: handleSuccess })
  cal('on', { action: 'bookingSuccessful', callback: handleSuccess })
}
