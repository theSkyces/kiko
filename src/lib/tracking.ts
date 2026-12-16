export const GA_MEASUREMENT_ID = 'G-9FRSDHG1BJ'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

export function buildTerraUrl(
  path: string,
  medium: 'booking_post' | 'booking_footer',
  content: string,
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`https://www.terraprintistra.com${normalizedPath}`)
  url.searchParams.set('ref', 'kiko')
  url.searchParams.set('utm_source', 'theartisankiko')
  url.searchParams.set('utm_medium', medium)
  url.searchParams.set('utm_campaign', 'sisanje_to_tisak')
  url.searchParams.set('utm_content', content)
  return url.toString()
}

export function trackEvent(
  name: string,
  params?: Record<string, string | number | boolean>,
): void {
  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params ?? {})
    }
  } catch {
    // Ignore analytics errors if blocked by an extension
  }
}
