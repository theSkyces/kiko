import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Calendar,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { PostBookingPrintUpsell } from './components/PostBookingPrintUpsell'
import { HAIRCUT_SERVICES, KIKO_AVATAR_URL } from './data/services'
import { initCalModal } from './lib/calModal'
import { buildTerraUrl, trackEvent } from './lib/tracking'
import type { BookedAppointment, HaircutService } from './types'

function KikoAvatar() {
  const [imgError, setImgError] = useState(false)

  if (imgError) {
    return (
      <div
        aria-label="The Artisan Kiko"
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#4a1d24] bg-[#2b0f14] text-xl font-bold tracking-wider text-[#f3e6e8]"
      >
        AK
      </div>
    )
  }

  return (
    <img
      src={KIKO_AVATAR_URL}
      alt="The Artisan Kiko"
      onError={() => setImgError(true)}
      className="h-20 w-20 shrink-0 rounded-full border border-[#262626] object-cover"
    />
  )
}

export function App() {
  const lastServiceRef = useRef<HaircutService>(HAIRCUT_SERVICES[0])
  const [bookedAppointment, setBookedAppointment] =
    useState<BookedAppointment | null>(() => {
      const params = new URLSearchParams(window.location.search)
      if (params.get('preview') === 'potvrda') {
        return {
          title: HAIRCUT_SERVICES[0].title,
          isPreview: true,
        }
      }
      return null
    })
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    initCalModal(
      (booking) => {
        trackEvent('kiko_booking_completed', {
          service_title: booking.title,
        })
        setBookedAppointment(booking)
      },
      () => lastServiceRef.current.title,
    )
  }, [])

  useEffect(() => {
    if (bookedAppointment) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [bookedAppointment])

  function handleOpenPreview() {
    setBookedAppointment({
      title: lastServiceRef.current.title,
      isPreview: true,
    })
  }

  function handleCopyShareLink() {
    const shareUrl = `${window.location.origin}${window.location.pathname}`
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2000)
    })
  }

  const footerTerraUrl = buildTerraUrl('/', 'booking_footer', 'footer_direct')

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#fafafa]">
      <main
        className={`mx-auto px-4 py-8 sm:px-6 sm:py-12 ${
          bookedAppointment ? 'max-w-[920px]' : 'max-w-[760px]'
        }`}
      >
        {/* Host Profile Header (The Artisan Kiko) */}
        <header className="mb-6 rounded-xl border border-[#262626] bg-[#171717] p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <KikoAvatar />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold tracking-tight text-[#fafafa]">
                    The Artisan Kiko
                  </h1>
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#2f2f2f] bg-[#222222] px-2 py-0.5 text-xs text-[#d4d4d4]">
                    <MapPin className="h-3 w-3 text-[#a3a3a3]" />
                    Istra · Uživo
                  </span>
                </div>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-[#a3a3a3]">
                  Odaberi uslugu ispod i rezerviraj slobodan termin. Termin je potvrđen čim
                  stigne potvrdni e-mail.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#2e2e2e] bg-[#202020] px-3 py-2 text-xs font-medium text-[#d4d4d4] transition hover:bg-[#2a2a2a] hover:text-[#fafafa] sm:self-center"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Link kopiran!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Kopiraj link
                </>
              )}
            </button>
          </div>
        </header>

        {bookedAppointment ? (
          <PostBookingPrintUpsell
            booking={bookedAppointment}
            onBackToCalendar={() => {
              const url = new URL(window.location.href)
              url.searchParams.delete('preview')
              window.history.replaceState({}, '', url.toString())
              setBookedAppointment(null)
            }}
          />
        ) : (
          <div className="space-y-6">
            {/* 2 Haircut Service Cards opening native Cal.com Modal */}
            <section aria-label="Odabir usluge šišanja">
              <div className="overflow-hidden rounded-xl border border-[#262626] bg-[#171717] divide-y divide-[#262626]">
                {HAIRCUT_SERVICES.map((service) => (
                  <div
                    key={service.id}
                    className="group bg-[#171717] p-5 transition hover:bg-[#222222] sm:p-6"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-base font-semibold text-[#fafafa]">
                          {service.title}
                        </h2>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#a3a3a3]">
                          {service.description}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#333] bg-[#1c1c1c] px-2 py-0.5 text-xs font-medium tabular-nums text-[#d4d4d4]">
                            <Clock className="h-3 w-3 text-[#a3a3a3]" />
                            {service.duration}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#333] bg-[#1c1c1c] px-2 py-0.5 text-xs font-medium text-[#d4d4d4]">
                            <ClipboardCheck className="h-3 w-3 text-[#a3a3a3]" />
                            {service.badge}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                        <button
                          type="button"
                          data-cal-link={service.calLink}
                          data-cal-config='{"layout":"month_view","theme":"dark"}'
                          onClick={() => {
                            lastServiceRef.current = service
                            trackEvent('kiko_service_click', {
                              service_id: service.id,
                              service_title: service.title,
                            })
                          }}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#fafafa] px-4 py-2.5 text-sm font-semibold text-[#141414] transition hover:bg-[#e5e5e5]"
                        >
                          <Calendar className="h-4 w-4" />
                          Odaberi termin
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </button>

                        <a
                          href={`https://cal.com/${service.calLink}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackEvent('kiko_service_click', {
                              service_id: service.id,
                              service_title: service.title,
                            })
                          }
                          className="inline-flex items-center justify-center gap-1 text-xs text-[#a3a3a3] transition hover:text-[#fafafa]"
                        >
                          Otvori na Cal.com
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Terra Print Istra Partner Card */}
            <footer className="font-body-terra rounded-xl border border-[#ece3d4]/12 bg-[#1a1512] p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5 sm:items-center">
                  <img
                    src={`${import.meta.env.BASE_URL}brand/terra-logo-mark.svg`}
                    alt="Terra Print Istra"
                    className="h-10 w-10 shrink-0 rounded-lg border border-[#ece3d4]/10 bg-[#100d0b] p-1.5 object-contain"
                  />
                  <div>
                    <p className="font-mono-terra text-[10px] tracking-[0.1em] text-[#dd8a5b] uppercase">
                      Terra Print Istra · Partner salona
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#ece3d4]/90 sm:text-sm">
                      Usput trebaš majice, stickere ili naljepnice? Pokupi ih kad dođeš na
                      šišanje — bez poštarine.
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleOpenPreview}
                    className="font-mono-terra inline-flex items-center justify-center gap-2 rounded-lg border border-[#dd8a5b]/35 bg-[#c4432a]/20 px-3.5 py-2.5 text-xs font-bold tracking-wide text-[#dd8a5b] uppercase transition hover:bg-[#c4432a] hover:text-[#ece3d4]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Pogledaj ponudu tiska uz termin
                  </button>

                  <a
                    href={footerTerraUrl}
                    target="_blank"
                    rel="noopener"
                    onClick={() =>
                      trackEvent('terra_forward_click', {
                        destination: '/',
                        utm_content: 'footer_direct',
                        auto_forward: false,
                      })
                    }
                    className="font-mono-terra inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#ece3d4]/15 bg-[#100d0b] px-3.5 py-2.5 text-xs font-semibold text-[#ece3d4] transition hover:border-[#dd8a5b]/60 hover:text-[#dd8a5b]"
                  >
                    Idi na terraprintistra.com
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </footer>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
