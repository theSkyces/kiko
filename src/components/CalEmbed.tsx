import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import type { BookedAppointment, HaircutService } from '../types'

let embedCounter = 0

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

interface CalEmbedProps {
  service: HaircutService
  onBookingSuccess: (booking: BookedAppointment) => void
}

export function CalEmbed({ service, onBookingSuccess }: CalEmbedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const onSuccessRef = useRef(onBookingSuccess)
  onSuccessRef.current = onBookingSuccess

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    let cancelled = false
    const container = containerRef.current
    if (!container) return

    embedCounter += 1
    const seq = embedCounter
    const instanceNs = `${service.namespace}-${seq}`
    const mountId = `cal-inline-${instanceNs}`

    setStatus('loading')
    container.innerHTML = ''

    const inner = document.createElement('div')
    inner.id = mountId
    inner.style.width = '100%'
    inner.style.minHeight = '640px'
    inner.style.overflow = 'auto'
    container.appendChild(inner)

    try {
      initCalBootstrap()
      const cal = window.Cal
      if (!cal) {
        setStatus('error')
        return
      }

      cal('init', instanceNs, { origin: 'https://app.cal.com' })

      const nsApi = cal.ns?.[instanceNs]
      if (!nsApi) {
        setStatus('error')
        return
      }

      nsApi('inline', {
        elementOrSelector: `#${mountId}`,
        calLink: service.calLink,
        layout: 'month_view',
        config: {
          layout: 'month_view',
          theme: 'dark',
        },
      })

      nsApi('ui', {
        theme: 'dark',
        styles: {
          branding: { brandColor: '#fafafa' },
        },
        hideEventTypeDetails: false,
        layout: 'month_view',
      })

      const handleSuccess = (event: unknown) => {
        if (cancelled) return
        const detail = (event as { detail?: { data?: Record<string, unknown> } })?.detail
        const data = detail?.data ?? {}
        onSuccessRef.current({
          uid: typeof data.uid === 'string' ? data.uid : undefined,
          title:
            typeof data.title === 'string' && data.title.trim()
              ? data.title
              : service.title,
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

      nsApi('on', { action: 'bookingSuccessfulV2', callback: handleSuccess })
      nsApi('on', { action: 'bookingSuccessful', callback: handleSuccess })
      nsApi('on', {
        action: 'linkReady',
        callback: () => {
          if (!cancelled) setStatus('ready')
        },
      })

      const checkIframeTimer = window.setInterval(() => {
        if (cancelled) return
        if (inner.querySelector('iframe')) {
          setStatus('ready')
          window.clearInterval(checkIframeTimer)
        }
      }, 400)

      const fallbackTimer = window.setTimeout(() => {
        window.clearInterval(checkIframeTimer)
        if (!cancelled && !inner.querySelector('iframe')) {
          setStatus('error')
        }
      }, 10000)

      return () => {
        cancelled = true
        window.clearInterval(checkIframeTimer)
        window.clearTimeout(fallbackTimer)
        container.innerHTML = ''
      }
    } catch {
      if (!cancelled) setStatus('error')
    }

    return () => {
      cancelled = true
      if (container) container.innerHTML = ''
    }
  }, [service.calLink, service.namespace, service.title])

  return (
    <div className="relative rounded-xl border border-[#262626] bg-[#171717] p-2 sm:p-4">
      {status === 'loading' && (
        <div className="flex items-center justify-center gap-2.5 py-6 text-sm text-[#a3a3a3]">
          <Loader2 className="h-4 w-4 animate-spin text-[#fafafa]" />
          <span>Učitavam slobodne termine za {service.title}...</span>
        </div>
      )}

      {status === 'error' ? (
        <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
          <p className="text-sm text-[#d4d4d4]">
            Kalendar se nije uspio učitati unutar okvira (npr. zbog blokatora u pregledniku).
          </p>
          <a
            href={`https://cal.com/${service.calLink}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#fafafa] px-4 py-2.5 text-sm font-medium text-[#141414] transition hover:bg-[#e5e5e5]"
          >
            Otvori direktno na Cal.com
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      ) : (
        <div ref={containerRef} className="w-full overflow-x-auto" />
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#262626] px-2 pt-3 text-xs text-[#a3a3a3]">
        <span>
          Odabrana usluga: <strong className="font-medium text-[#fafafa]">{service.title}</strong> ({service.duration})
        </span>
        <a
          href={`https://cal.com/${service.calLink}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[#d4d4d4] underline decoration-[#404040] underline-offset-4 transition hover:text-[#fafafa]"
        >
          Otvori direktno na Cal.com
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  )
}
