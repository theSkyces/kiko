import { useEffect, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ExternalLink,
  Instagram,
  Mail,
  PauseCircle,
  Send,
  Sparkles,
} from 'lucide-react'
import { PRINT_OFFERS } from '../data/services'
import { buildTerraUrl, trackEvent } from '../lib/tracking'
import type { BookedAppointment, PrintOfferId } from '../types'

interface PostBookingPrintUpsellProps {
  booking: BookedAppointment
  onBackToCalendar: () => void
}

const OFFER_FORWARD_PATHS: Record<
  PrintOfferId,
  { path: string; utmContent: string; label: string }
> = {
  stickers: {
    path: '/handle-naljepnice/',
    utmContent: 'card_handle_stickers',
    label: 'Otvori alat na terraprintistra.com',
  },
  apparel: {
    path: '/majice/',
    utmContent: 'card_majice',
    label: 'Otvori alat na terraprintistra.com',
  },
  samples: {
    path: '/naljepnice/',
    utmContent: 'card_naljepnice_uzorci',
    label: 'Otvori alat na terraprintistra.com',
  },
}

const CONFIGURATOR_LINKS = [
  { label: '@handle naljepnice', path: '/handle-naljepnice/', content: 'config_handle' },
  { label: 'Stickery i naljepnice', path: '/naljepnice/', content: 'config_naljepnice' },
  { label: 'Majice i hoodice', path: '/majice/', content: 'config_majice' },
  { label: 'Posteri i cerade', path: '/posteri/', content: 'config_posteri' },
  { label: 'Grafike za motor', path: '/grafike-za-motor/', content: 'config_moto' },
]

function formatCroatianSlot(iso?: string): string {
  if (!iso) return 'Tvoj odabrani termin šišanja'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return 'Tvoj odabrani termin šišanja'
  return new Intl.DateTimeFormat('hr-HR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Zagreb',
  }).format(d)
}

export function PostBookingPrintUpsell({
  booking,
  onBackToCalendar,
}: PostBookingPrintUpsellProps) {
  const [selectedOffer, setSelectedOffer] = useState<PrintOfferId>('stickers')
  const [contact, setContact] = useState('')
  const [details, setDetails] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sentState, setSentState] = useState<'idle' | 'sent' | 'fallback'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const [countdown, setCountdown] = useState<number>(10)
  const [autoPaused, setAutoPaused] = useState<boolean>(Boolean(booking.isPreview))

  useEffect(() => {
    if (booking.isPreview || autoPaused) return

    if (countdown <= 0) {
      const targetUrl = buildTerraUrl('/', 'booking_post', 'auto_forward')
      trackEvent('terra_forward_click', {
        destination: '/',
        utm_content: 'auto_forward',
        auto_forward: true,
      })
      window.location.href = targetUrl
      return
    }

    const timer = window.setTimeout(() => {
      setCountdown((c) => c - 1)
    }, 1000)

    return () => window.clearTimeout(timer)
  }, [autoPaused, booking.isPreview, countdown])

  function pauseAutoForward() {
    if (!autoPaused) setAutoPaused(true)
  }

  const activeOffer =
    PRINT_OFFERS.find((o) => o.id === selectedOffer) ?? PRINT_OFFERS[0]
  const formattedTime = formatCroatianSlot(booking.startTime)

  const primaryForwardUrl = buildTerraUrl('/', 'booking_post', 'post_booking_primary')
  const immediateForwardUrl = buildTerraUrl('/', 'booking_post', 'auto_forward_now')

  const mailtoHref = (() => {
    const subject = encodeURIComponent(
      `Terra Print x Kiko (KIKO10) — ${activeOffer.title}`,
    )
    const body = encodeURIComponent(
      [
        `Pozdrav Terra Print Istra!`,
        ``,
        `Odabrana opcija: ${activeOffer.title} (${activeOffer.price})`,
        `Termin šišanja: ${booking.title} — ${formattedTime}`,
        `Kontakt (mob/e-mail): ${contact || '-'}`,
        `Detalji / želje: ${details || '-'}`,
        `Izvor: The Artisan Kiko — post-booking (Kod: KIKO10)`,
      ].join('\n'),
    )
    return `mailto:terraprintistra@gmail.com?subject=${subject}&body=${body}`
  })()

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    pauseAutoForward()

    if (!contact.trim()) {
      setErrorMsg('Upiši broj mobitela ili e-mail da ti se možemo javiti s proofom.')
      return
    }
    if (!details.trim()) {
      setErrorMsg('Upiši ukratko što trebaš (npr. @handle, majica ili uzorci).')
      return
    }

    setErrorMsg('')
    setSubmitting(true)

    try {
      const response = await fetch(
        'https://formsubmit.co/ajax/terraprintistra@gmail.com',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            _subject: `Terra Print x The Artisan Kiko (KIKO10): ${activeOffer.title}`,
            _template: 'table',
            Kontakt: contact.trim(),
            Opcija: `${activeOffer.title} (${activeOffer.price})`,
            Detalji: details.trim(),
            Termin_sisanja: `${booking.title} — ${formattedTime}`,
            Rezervacija_UID: booking.uid || (booking.isPreview ? 'PREGLED' : 'Cal.com'),
            Izvor: 'The Artisan Kiko — post-booking',
            Kod_popusta: 'KIKO10 (+10% popusta / besplatan proof)',
          }),
        },
      )

      const data = (await response.json().catch(() => null)) as {
        success?: string | boolean
      } | null

      if (response.ok && (data?.success === 'true' || data?.success === true)) {
        trackEvent('terra_quick_lead', { offer_id: selectedOffer })
        setSentState('sent')
      } else {
        setSentState('fallback')
      }
    } catch {
      setSentState('fallback')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Haircut Confirmation Banner */}
      <div className="rounded-xl border border-[#262626] bg-[#171717] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-[#fafafa] sm:text-xl">
                  Zahtjev za termin šišanja je poslan!
                </h2>
                {booking.isPreview && (
                  <span className="rounded-full border border-[#dd8a5b]/40 bg-[#c4432a]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#dd8a5b]">
                    Način pregleda (bez stvarne rezervacije)
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-[#d4d4d4]">
                <span className="font-medium text-[#fafafa]">{booking.title}</span>
                {' · '}
                <span className="capitalize text-[#d4d4d4]">{formattedTime}</span>
              </p>
              <p className="mt-1.5 text-xs text-[#a3a3a3]">
                Provjeri e-mail — termin vrijedi čim ga Kiko potvrdi.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToCalendar}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-[#333] bg-[#222] px-3 py-2 text-xs font-medium text-[#d4d4d4] transition hover:bg-[#2a2a2a] hover:text-[#fafafa]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Natrag na kalendar
          </button>
        </div>

        {/* Auto-forward bar for real bookings / preview explanation */}
        {booking.isPreview ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#ece3d4]/10 bg-[#121212] px-3.5 py-2.5 text-xs text-[#a3a3a3]">
            <span>
              Kod prave rezervacije šišanja stranica automatski preusmjerava na{' '}
              <strong className="text-[#fafafa]">terraprintistra.com</strong> nakon 10s
              (osim ako klijent krene ispunjavati brzi upit).
            </span>
          </div>
        ) : !autoPaused ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#dd8a5b]/35 bg-[#241d18] px-4 py-3">
            <p className="text-xs font-medium text-[#ece3d4] sm:text-sm">
              Preusmjeravanje na{' '}
              <strong className="text-[#dd8a5b]">terraprintistra.com</strong> za{' '}
              <span className="font-mono-terra font-bold tabular-nums">{countdown}s</span>...
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={immediateForwardUrl}
                onClick={() =>
                  trackEvent('terra_forward_click', {
                    destination: '/',
                    utm_content: 'auto_forward_now',
                    auto_forward: false,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#c4432a] px-3 py-1.5 text-xs font-semibold text-[#ece3d4] transition hover:bg-[#8c2d1a]"
              >
                Otvori odmah
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={pauseAutoForward}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ece3d4]/20 bg-[#100d0b] px-3 py-1.5 text-xs font-medium text-[#d4d4d4] transition hover:text-[#fafafa]"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                Ostani ovdje (brzi upit)
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Terra Print Istra Post-Booking Conversion Block */}
      <section className="font-body-terra rounded-2xl border border-[#ece3d4]/15 bg-[#1a1512] p-5 shadow-2xl sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece3d4]/10 pb-5">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}brand/terra-logo-mark.svg`}
              alt="Terra Print Istra"
              className="h-10 w-10 rounded-lg border border-[#ece3d4]/10 bg-[#100d0b] p-1.5 object-contain"
            />
            <div>
              <p className="font-mono-terra text-[11px] tracking-[0.12em] text-[#a99e8b] uppercase">
                Terra Print Istra · Partner salona
              </p>
              <p className="text-sm font-semibold text-[#ece3d4]">
                Custom tisak iz Istre · Tvoj dizajn, naš tisak
              </p>
            </div>
          </div>

          <span className="font-mono-terra inline-flex items-center gap-1.5 rounded-full border border-[#dd8a5b]/35 bg-[#c4432a]/20 px-3 py-1 text-[11px] font-bold tracking-[0.06em] text-[#dd8a5b] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            POGODNOST ZA KLIJENTE SALONA · BESPLATAN PROOF + 10% POPUSTA
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="font-display text-2xl leading-tight tracking-wide text-[#ece3d4] uppercase sm:text-3xl">
              POKUPI TISAK KAD DOĐEŠ NA ŠIŠANJE — BEZ POŠTARINE
            </h3>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#a99e8b]">
              Kad već dolaziš na stolicu, možemo ti usput pripremiti naljepnice, majice ili
              donijeti uzorke materijala. Ništa se ne tiska dok ne odobriš digitalni proof.
            </p>
          </div>

          <a
            href={primaryForwardUrl}
            target="_blank"
            rel="noopener"
            onClick={() => {
              pauseAutoForward()
              trackEvent('terra_forward_click', {
                destination: '/',
                utm_content: 'post_booking_primary',
                auto_forward: false,
              })
            }}
            className="font-mono-terra inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#ece3d4] px-4 py-3 text-xs font-bold tracking-wide text-[#100d0b] uppercase transition hover:bg-[#dd8a5b] hover:text-[#100d0b]"
          >
            Otvori terraprintistra.com (s Kiko preporukom)
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* 3 Quick One-Click Conversion Cards */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PRINT_OFFERS.map((offer) => {
            const isSelected = offer.id === selectedOffer
            const forwardCfg = OFFER_FORWARD_PATHS[offer.id]
            const cardTerraUrl = buildTerraUrl(
              forwardCfg.path,
              'booking_post',
              forwardCfg.utmContent,
            )

            return (
              <div
                key={offer.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  isSelected
                    ? 'border-[#c4432a] bg-[#241d18] ring-1 ring-[#c4432a]/60'
                    : 'border-[#ece3d4]/12 bg-[#100d0b]/70 hover:border-[#dd8a5b]/45 hover:bg-[#241d18]/70'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    pauseAutoForward()
                    setSelectedOffer(offer.id)
                    if (sentState !== 'idle') setSentState('idle')
                  }}
                  className="text-left"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-terra text-[10px] tracking-[0.08em] text-[#dd8a5b] uppercase">
                      {offer.tag}
                    </span>
                    <span
                      className={`h-2.5 w-2.5 rounded-full border transition ${
                        isSelected
                          ? 'border-[#c4432a] bg-[#c4432a]'
                          : 'border-[#a99e8b]/40 bg-transparent'
                      }`}
                    />
                  </div>
                  <h4 className="mt-2 text-sm font-semibold leading-snug text-[#ece3d4]">
                    {offer.title}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#a99e8b]">
                    {offer.description}
                  </p>
                </button>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#ece3d4]/10 pt-2.5">
                  <span className="font-mono-terra text-xs font-bold text-[#dd8a5b]">
                    {offer.price}
                  </span>
                  <a
                    href={cardTerraUrl}
                    target="_blank"
                    rel="noopener"
                    onClick={() => {
                      pauseAutoForward()
                      trackEvent('terra_forward_click', {
                        destination: forwardCfg.path,
                        utm_content: forwardCfg.utmContent,
                        auto_forward: false,
                      })
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#ece3d4]/85 transition hover:text-[#dd8a5b]"
                  >
                    {forwardCfg.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )
          })}
        </div>

        {/* Ultra-short 1-step Quick Send Form */}
        <div className="mt-6 rounded-xl border border-[#ece3d4]/12 bg-[#100d0b] p-4 sm:p-5">
          {sentState === 'sent' ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <h4 className="text-base font-semibold text-[#ece3d4]">
                    Upit je poslan u Terra Print Istra!
                  </h4>
                  <p className="mt-1 text-sm text-[#a99e8b]">
                    Javit ćemo ti se uskoro s digitalnim proofom kako bi te sve dočekalo na
                    terminu šišanja (s uračunatim kodom <strong className="text-[#dd8a5b]">KIKO10</strong>).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <a
                  href="https://instagram.com/terraprintistra"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#c4432a] px-4 py-2 text-xs font-semibold text-[#ece3d4] transition hover:bg-[#8c2d1a]"
                >
                  <Instagram className="h-4 w-4" />
                  Pošalji sliku ili logo u DM @terraprintistra
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSentState('idle')
                    setDetails('')
                  }}
                  className="rounded-lg border border-[#ece3d4]/15 px-3 py-2 text-xs text-[#a99e8b] transition hover:text-[#ece3d4]"
                >
                  Pošalji još jedan upit
                </button>
              </div>
            </div>
          ) : sentState === 'fallback' ? (
            <div className="space-y-3">
              <p className="text-sm text-[#ece3d4]">
                Automatsko slanje trenutno čeka potvrdu — pošalji isti ovaj upit jednim klikom
                putem e-maila ili Instagram DM-a (sve je već ispunjeno):
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={mailtoHref}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#c4432a] px-4 py-2.5 text-xs font-semibold text-[#ece3d4] transition hover:bg-[#8c2d1a]"
                >
                  <Mail className="h-4 w-4" />
                  Pošalji e-mailom (terraprintistra@gmail.com)
                </a>
                <a
                  href="https://instagram.com/terraprintistra"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#ece3d4]/20 bg-[#1a1512] px-4 py-2.5 text-xs font-semibold text-[#ece3d4] transition hover:border-[#dd8a5b]"
                >
                  <Instagram className="h-4 w-4" />
                  DM @terraprintistra
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#ece3d4]">
                  Brzi upit uz termin:{' '}
                  <span className="text-[#dd8a5b]">{activeOffer.title}</span>
                </p>
                <span className="font-mono-terra text-[11px] text-[#a99e8b]">
                  Kod KIKO10 uključen
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="terra-contact"
                    className="mb-1.5 block text-xs font-medium text-[#ece3d4]"
                  >
                    Ime i kontakt (mobitel ili e-mail) *
                  </label>
                  <input
                    id="terra-contact"
                    type="text"
                    required
                    value={contact}
                    onFocus={pauseAutoForward}
                    onChange={(e) => {
                      pauseAutoForward()
                      setContact(e.target.value)
                    }}
                    placeholder="Npr. Marko · 091 123 4567 ili marko@mail.com"
                    className="w-full rounded-lg border border-[#ece3d4]/15 bg-[#1a1512] px-3 py-2.5 text-sm text-[#ece3d4] placeholder-[#a99e8b]/60 outline-none transition focus:border-[#c4432a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="terra-details"
                    className="mb-1.5 block text-xs font-medium text-[#ece3d4]"
                  >
                    Što trebaš / @handle / veličine / količina *
                  </label>
                  <textarea
                    id="terra-details"
                    required
                    rows={2}
                    value={details}
                    onFocus={pauseAutoForward}
                    onChange={(e) => {
                      pauseAutoForward()
                      setDetails(e.target.value)
                    }}
                    placeholder={activeOffer.placeholder}
                    className="w-full resize-y rounded-lg border border-[#ece3d4]/15 bg-[#1a1512] px-3 py-2 text-sm text-[#ece3d4] placeholder-[#a99e8b]/60 outline-none transition focus:border-[#c4432a]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-red-400">{errorMsg}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-[#a99e8b]">
                  Imaš već gotov logo/sliku? Nakon slanja možeš ga ubaciti i u Instagram DM{' '}
                  <a
                    href="https://instagram.com/terraprintistra"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#dd8a5b] underline underline-offset-2"
                  >
                    @terraprintistra
                  </a>
                  .
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="font-mono-terra inline-flex items-center gap-2 rounded-lg bg-[#c4432a] px-5 py-2.5 text-xs font-bold tracking-wider text-[#ece3d4] uppercase transition hover:bg-[#8c2d1a] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {submitting ? 'Šaljem...' : 'Dodaj uz moj termin šišanja'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Direct UTM-tracked Web Configurators & Instagram Links */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ece3d4]/10 pt-4 text-xs text-[#a99e8b]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {CONFIGURATOR_LINKS.map((item) => (
              <a
                key={item.path}
                href={buildTerraUrl(item.path, 'booking_post', item.content)}
                target="_blank"
                rel="noopener"
                onClick={() => {
                  pauseAutoForward()
                  trackEvent('terra_forward_click', {
                    destination: item.path,
                    utm_content: item.content,
                    auto_forward: false,
                  })
                }}
                className="inline-flex items-center gap-1 text-[#ece3d4] transition hover:text-[#dd8a5b]"
              >
                {item.label}
                <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>

          <a
            href="https://instagram.com/terraprintistra"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#dd8a5b] transition hover:text-[#ece3d4]"
          >
            <Instagram className="h-3.5 w-3.5" />
            @terraprintistra
          </a>
        </div>
      </section>
    </div>
  )
}
