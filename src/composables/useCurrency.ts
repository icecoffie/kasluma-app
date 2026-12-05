import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getCurrencyMeta } from '@/lib/currencies'
import type { CurrencyCode } from '@/types'

export function useCurrency() {
  const authStore = useAuthStore()

  const currencyCode = computed<CurrencyCode>(() => authStore.profile?.currency ?? 'IDR')
  const meta = computed(() => getCurrencyMeta(currencyCode.value))

  function format(amount: number, overrideCode?: CurrencyCode): string {
    const active = overrideCode ? getCurrencyMeta(overrideCode) : meta.value
    const safeAmount = Number.isFinite(amount) ? amount : 0
    const rounded = active.decimals === 0 ? Math.round(safeAmount) : safeAmount

    return new Intl.NumberFormat(active.locale, {
      style: 'currency',
      currency: active.code,
      minimumFractionDigits: active.decimals,
      maximumFractionDigits: active.decimals
    }).format(rounded)
  }

  function formatCompactChip(amount: number): string {
    if (currencyCode.value === 'IDR' && amount >= 1000) {
      return `${amount / 1000}rb`
    }
    return `${meta.value.symbol}${amount}`
  }

  return {
    currencyCode,
    meta,
    format,
    formatCompactChip
  }
}
