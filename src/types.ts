export interface HaircutService {
  id: string
  namespace: string
  title: string
  duration: string
  calLink: string
  description: string
  badge: string
}

export interface BookedAppointment {
  uid?: string
  title: string
  startTime?: string
  endTime?: string
  isPreview?: boolean
}

export type PrintOfferId = 'stickers' | 'apparel' | 'samples'

export interface PrintOffer {
  id: PrintOfferId
  title: string
  price: string
  description: string
  placeholder: string
  tag: string
}
