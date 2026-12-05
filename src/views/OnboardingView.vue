<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { motion } from 'motion-v'
import { Search, Check, ArrowRight } from 'lucide-vue-next'
import AiOrb from '@/components/AiOrb.vue'
import GlassCard from '@/components/GlassCard.vue'
import { CURRENCIES } from '@/lib/currencies'
import { useAuthStore } from '@/stores/auth'
import { useCurrency } from '@/composables/useCurrency'
import type { CurrencyCode } from '@/types'

const router = useRouter()
const authStore = useAuthStore()
const { format } = useCurrency()

const search = ref('')
const selectedCurrency = ref<CurrencyCode>('IDR')
const startingBalanceRaw = ref('')
const monthlyBudgetRaw = ref('')
const saving = ref(false)
const errorMessage = ref('')

const filteredCurrencies = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return CURRENCIES
  return CURRENCIES.filter(
    (c) =>
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.symbol.toLowerCase().includes(q)
  )
})

const parsedBalance = computed(() => Number(startingBalanceRaw.value) || 0)
const parsedBudget = computed(() => Number(monthlyBudgetRaw.value) || 0)

async function finishOnboarding() {
  errorMessage.value = ''
  if (parsedBalance.value < 0 || parsedBudget.value < 0) {
    errorMessage.value = 'Nilai saldo dan anggaran tidak boleh negatif.'
    return
  }
  saving.value = true
  try {
    await authStore.completeOnboarding({
      currency: selectedCurrency.value,
      startingBalance: Math.max(0, parsedBalance.value),
      monthlyBudget: Math.max(0, parsedBudget.value)
    })
    router.push('/')
  } catch {
    errorMessage.value = 'Gagal menyimpan preferensi. Coba lagi.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="min-h-dvh flex items-center justify-center p-4 sm:p-6">
    <motion.div
      :initial="{ opacity: 0, y: 18 }"
      :animate="{ opacity: 1, y: 0 }"
      class="w-full max-w-lg"
    >
      <div class="flex flex-col items-center text-center mb-5">
        <AiOrb size="md" class="mb-3" />
        <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white text-balance">
          Atur Preferensi Awal
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-sky-100/80 mt-1">
          Pilih mata uang utama dan target anggaran Anda (bisa diubah kapan saja)
        </p>
      </div>

      <GlassCard padding="p-5 sm:p-7" class="space-y-5">
        <div
          v-if="errorMessage"
          class="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold"
        >
          {{ errorMessage }}
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
            Mata Uang Utama
          </label>
          <div class="relative mb-2.5">
            <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              v-model="search"
              type="text"
              placeholder="Cari IDR, USD, SGD, Yen..."
              class="w-full min-h-11 pl-10 pr-4 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            <button
              v-for="curr in filteredCurrencies"
              :key="curr.code"
              type="button"
              @click="selectedCurrency = curr.code"
              class="min-h-12 px-3.5 py-2 rounded-2xl border text-left flex items-center justify-between transition cursor-pointer"
              :class="
                selectedCurrency === curr.code
                  ? 'bg-sky-600 text-white border-sky-500 shadow-md shadow-sky-500/25'
                  : 'bg-white/80 dark:bg-white/5 border-sky-100 dark:border-white/10 text-slate-800 dark:text-slate-100 hover:bg-sky-50 dark:hover:bg-white/10'
              "
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="text-xl leading-none">{{ curr.flag }}</span>
                <div class="min-w-0">
                  <p class="text-xs font-bold">{{ curr.code }} · {{ curr.symbol }}</p>
                  <p
                    class="text-[11px] truncate"
                    :class="selectedCurrency === curr.code ? 'text-sky-100' : 'text-slate-500 dark:text-sky-200/70'"
                  >
                    {{ curr.name }}
                  </p>
                </div>
              </div>
              <Check v-if="selectedCurrency === curr.code" class="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Saldo Awal (Opsional)
            </label>
            <input
              v-model="startingBalanceRaw"
              type="number"
              min="0"
              placeholder="0"
              class="w-full min-h-12 px-4 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 tabular-nums"
            />
            <p class="text-[11px] text-slate-500 dark:text-sky-200/70 mt-1 tabular-nums">
              Pratinjau: {{ format(parsedBalance, selectedCurrency) }}
            </p>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Anggaran Bulanan (Opsional)
            </label>
            <input
              v-model="monthlyBudgetRaw"
              type="number"
              min="0"
              placeholder="0"
              class="w-full min-h-12 px-4 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 tabular-nums"
            />
            <p class="text-[11px] text-slate-500 dark:text-sky-200/70 mt-1 tabular-nums">
              Pratinjau: {{ format(parsedBudget, selectedCurrency) }}
            </p>
          </div>
        </div>

        <button
          type="button"
          :disabled="saving"
          @click="finishOnboarding"
          class="w-full min-h-12 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm shadow-lg shadow-sky-500/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{{ saving ? 'Menyimpan...' : 'Mulai Kelola Keuangan' }}</span>
          <ArrowRight class="w-4 h-4" />
        </button>
      </GlassCard>
    </motion.div>
  </div>
</template>
