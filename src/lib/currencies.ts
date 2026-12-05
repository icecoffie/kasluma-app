import type { CurrencyCode, CurrencyMeta } from '@/types'

export const CURRENCIES: CurrencyMeta[] = [
  {
    code: 'IDR',
    name: 'Rupiah Indonesia',
    symbol: 'Rp',
    flag: '🇮🇩',
    locale: 'id-ID',
    decimals: 0,
    quickAmounts: [10000, 25000, 50000, 100000, 250000, 500000],
    defaultAdminFee: 2500
  },
  {
    code: 'USD',
    name: 'Dolar Amerika Serikat',
    symbol: '$',
    flag: '🇺🇸',
    locale: 'en-US',
    decimals: 2,
    quickAmounts: [5, 10, 25, 50, 100, 250],
    defaultAdminFee: 1
  },
  {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    flag: '🇪🇺',
    locale: 'de-DE',
    decimals: 2,
    quickAmounts: [5, 10, 25, 50, 100, 200],
    defaultAdminFee: 1
  },
  {
    code: 'GBP',
    name: 'Poundsterling Inggris',
    symbol: '£',
    flag: '🇬🇧',
    locale: 'en-GB',
    decimals: 2,
    quickAmounts: [5, 10, 25, 50, 100, 200],
    defaultAdminFee: 1
  },
  {
    code: 'SGD',
    name: 'Dolar Singapura',
    symbol: 'S$',
    flag: '🇸🇬',
    locale: 'en-SG',
    decimals: 2,
    quickAmounts: [5, 10, 20, 50, 100, 200],
    defaultAdminFee: 1
  },
  {
    code: 'MYR',
    name: 'Ringgit Malaysia',
    symbol: 'RM',
    flag: '🇲🇾',
    locale: 'ms-MY',
    decimals: 2,
    quickAmounts: [10, 25, 50, 100, 250, 500],
    defaultAdminFee: 1
  },
  {
    code: 'JPY',
    name: 'Yen Jepang',
    symbol: '¥',
    flag: '🇯🇵',
    locale: 'ja-JP',
    decimals: 0,
    quickAmounts: [500, 1000, 3000, 5000, 10000, 20000],
    defaultAdminFee: 110
  },
  {
    code: 'AUD',
    name: 'Dolar Australia',
    symbol: 'A$',
    flag: '🇦🇺',
    locale: 'en-AU',
    decimals: 2,
    quickAmounts: [5, 15, 30, 50, 100, 250],
    defaultAdminFee: 1
  },
  {
    code: 'SAR',
    name: 'Riyal Arab Saudi',
    symbol: 'SAR',
    flag: '🇸🇦',
    locale: 'ar-SA',
    decimals: 2,
    quickAmounts: [10, 25, 50, 100, 250, 500],
    defaultAdminFee: 2
  }
]

export function getCurrencyMeta(code: CurrencyCode): CurrencyMeta {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0]
}
