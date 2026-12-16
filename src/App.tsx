import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock,
  Copy,
  MapPin,
  Sparkles,
} from 'lucide-react'
import { CalEmbed } from './components/CalEmbed'
import { PostBookingPrintUpsell } from './components/PostBookingPrintUpsell'
import { HAIRCUT_SERVICES, KIKO_AVATAR_URL } from './data/services'
import type { BookedAppointment } from './types'

function KikoAvatar() {
  const [imgError, setImgError] = useState(false)

  if (imgError) {
    return (
      <div
        aria-label="The Artisan Kiko"
        className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#4a1d24] bg-[#2b0f14] text-lg font-bold tracking-wider text-[#f3e6e8]"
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
      className="h-16 w-16 shrink-0 rounded-full border border-[#262626] object-cover"
    />
  )
}

export function App() {
  const [selectedServiceId, setSelectedServiceId] = useState<string>(
    HAIRCUT_SERVICES[0].id,
  )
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
    if (bookedAppointment) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [bookedAppointment])

  const selectedService =
    HAIRCUT_SERVICES.find((s) => s.id === selectedServiceId) ?? HAIRCUT_SERVICES[0]

  function handleOpenPreview() {
    setBookedAppointment({
      title: selectedService.title,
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

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#fafafa]">
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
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
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#a3a3a3]">
                  Termin je rezerviran tek kad ga potvrdim. Nakon rezervacije dobiješ mail da
                  zahtjev čeka potvrdu, a kad ga potvrdim, stiže ti novi mail.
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
                  Kopiraj link stranice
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
            {/* 2 Haircut Service Selector Cards mirroring cal.com/theartisankiko */}
            <section aria-label="Odabir usluge šišanja">
              <div className="overflow-hidden rounded-xl border border-[#262626] bg-[#171717] divide-y divide-[#262626]">
                {HAIRCUT_SERVICES.map((service) => {
                  const isActive = service.id === selectedService.id
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => setSelectedServiceId(service.id)}
                      className={`group flex w-full items-start justify-between gap-4 px-5 py-4 text-left transition sm:px-6 ${
                        isActive
                          ? 'bg-[#262626]'
                          : 'bg-[#171717] hover:bg-[#212121]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-[#fafafa]">
                            {service.title}
                          </span>
                          {isActive && (
                            <span className="rounded bg-[#fafafa] px-1.5 py-0.5 text-[10px] font-semibold text-[#141414]">
                              Odabrano
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#a3a3a3] sm:text-sm">
                          {service.description}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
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

                      <ArrowRight
                        className={`mt-1 h-4 w-4 shrink-0 text-[#fafafa] transition-opacity ${
                          isActive
                            ? 'opacity-100'
                            : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Live Cal.com Inline Calendar */}
            <section aria-label="Kalendar slobodnih termina">
              <CalEmbed
                key={selectedService.id}
                service={selectedService}
                onBookingSuccess={(booking) => setBookedAppointment(booking)}
              />
            </section>

            {/* Subtle Terra Print Istra Footer Strip */}
            <footer className="font-body-terra rounded-xl border border-[#ece3d4]/12 bg-[#1a1512] px-5 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={`${import.meta.env.BASE_URL}brand/terra-logo-mark.svg`}
                    alt="Terra Print Istra"
                    className="h-9 w-9 shrink-0 rounded-lg border border-[#ece3d4]/10 bg-[#100d0b] p-1 object-contain"
                  />
                  <p className="text-xs leading-relaxed text-[#d4cab8] sm:text-sm">
                    Usput trebaš majice, stickere ili naljepnice? Možeš ih preuzeti kad dođeš
                    na šišanje — bez poštarine.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOpenPreview}
                  className="font-mono-terra inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-[#dd8a5b]/35 bg-[#c4432a]/20 px-4 py-2 text-xs font-bold tracking-wide text-[#dd8a5b] uppercase transition hover:bg-[#c4432a] hover:text-[#ece3d4]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Pogledaj ponudu tiska uz termin
                </button>
              </div>
            </footer>
          </div>
        )}
      </main>
    </div>
  )
}

export default App
