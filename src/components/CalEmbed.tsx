import { useEffect, useRef, useState } from 'react'
import { ExternalLink, Loader2 } from 'lucide-react'
import type { BookedAppointment, HaircutService } from '../types'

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

function ensureCalScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Cal?.loaded) {
      resolve()
      return
    }

    if (!window.Cal) {
      const calQueue: CalApi = function (...args: unknown[]) {
        const q = (calQueue.q = calQueue.q || [])
        q.push(args)
      } as CalApi
      calQueue.ns = {}
      calQueue.q = []
      window.Cal = calQueue
    }

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-cal-embed="true"]',
    )
    if (existing) {
      if (window.Cal?.loaded) {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Cal embed load error')), {
        once: true,
      })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://app.cal.com/embed/embed.js'
    script.async = true
    script.dataset.calEmbed = 'true'
    script.onload = () => {
      if (window.Cal) {
        window.Cal.loaded = true
      }
      resolve()
    }
    script.onerror = () => reject(new Error('Cal embed load error'))
    document.head.appendChild(script)
  })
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

    setStatus('loading')
    container.innerHTML = ''

    const mountId = `cal-inline-${service.namespace}`
    const inner = document.createElement('div')
    inner.id = mountId
    inner.style.width = '100%'
    inner.style.minHeight = '620px'
    container.appendChild(inner)

    ensureCalScript()
      .then(() => {
        if (cancelled || !window.Cal) return

        const cal = window.Cal
        cal('init', service.namespace, { origin: 'https://cal.com' })

        const nsApi = cal.ns?.[service.namespace]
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

        window.setTimeout(() => {
          if (!cancelled) setStatus((prev) => (prev === 'loading' ? 'ready' : prev))
        }, 2500)
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
      if (container) {
        container.innerHTML = ''
      }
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
