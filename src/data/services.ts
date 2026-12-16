import type { HaircutService, PrintOffer } from '../types'

export const KIKO_AVATAR_URL =
  'https://lh3.googleusercontent.com/a/ACg8ocJxukUCSwt9Fej3O42rZBWFP-r78tb9XL4BmR0Vvd3FjoZfmFo=s96-c'

export const HAIRCUT_SERVICES: HaircutService[] = [
  {
    id: 'sisanje',
    namespace: 'sisanje-50',
    title: 'Termin šišanja (Istra)',
    duration: '50 min',
    calLink: 'theartisankiko/termin-sisanja-istra',
    badge: 'Zahtijeva potvrdu',
    description:
      'Termin je rezerviran tek kad ga potvrdim. Nakon rezervacije dobiješ mail da zahtjev čeka potvrdu, a kad ga potvrdim, stiže ti novi mail.',
  },
  {
    id: 'sisanje-brada',
    namespace: 'sisanje-brada-60',
    title: 'Termin šišanja i uređivanja brade (Istra)',
    duration: '60 min',
    calLink: 'theartisankiko/termin-sisanja-i-uređivanja-brade-istra',
    badge: 'Zahtijeva potvrdu',
    description:
      'Termin je rezerviran tek kad ga potvrdim. Nakon rezervacije dobiješ mail da zahtjev čeka potvrdu, a kad ga potvrdim, stiže ti novi mail.',
  },
]

export const PRINT_OFFERS: PrintOffer[] = [
  {
    id: 'stickers',
    title: '@handle za auto/motor ili stickeri',
    price: 'od 5,90 € / 8,90 €',
    tag: 'Najpopularnije',
    description:
      'Upiši @handle ili pošalji logo — čeka te gotovo kad dođeš na šišanje.',
    placeholder:
      'Npr. @tvoj_instagram za staklo, bijela folija ~20 cm ili 20 kom stickera s logom...',
  },
  {
    id: 'apparel',
    title: 'Custom majica ili hoodie (od 1 kom)',
    price: 'od 10,00 €',
    tag: 'DTF / Flex tisak',
    description:
      'Za tebe, ekipu ili poklon — složimo besplatan digitalni proof prije termina.',
    placeholder:
      'Npr. crna majica veličina L, mali logo na prsa i veći tisak na leđa (ili hoodie M)...',
  },
  {
    id: 'samples',
    title: 'Pripremi uzorke na šišanju (obrt / firma / klub)',
    price: '0 € · bez obveze',
    tag: 'Za obrte i klubove',
    description:
      'Radne majice, naljepnice za kombi ili cerade — pogledamo uzorke dok si na terminu.',
    placeholder:
      'Npr. imam obrt za keramiku, trebam pogledati uzorke radnih majica i folija za kombi...',
  },
]
