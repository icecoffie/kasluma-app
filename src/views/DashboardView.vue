<script setup lang="ts">
import { ref, computed } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Sparkles,
  PiggyBank
} from 'lucide-vue-next'
import GlassCard from '@/components/GlassCard.vue'
import AiOrb from '@/components/AiOrb.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import AnimatedCounter from '@/components/AnimatedCounter.vue'
import CategoryIcon from '@/components/CategoryIcon.vue'
import DonutChart from '@/components/DonutChart.vue'
import WeeklyBarChart from '@/components/WeeklyBarChart.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useTransactionsStore } from '@/stores/transactions'
import { useCurrency } from '@/composables/useCurrency'
import { useTheme } from '@/composables/useTheme'
import { generateDashboardInsight } from '@/lib/aiEngine'
import type { Transaction } from '@/types'

const emit = defineEmits<{
  editTransaction: [tx: Transaction]
  openAdd: []
}>()

const authStore = useAuthStore()
const categoriesStore = useCategoriesStore()
const transactionsStore = useTransactionsStore()
const { format } = useCurrency()
const { isDark, toggleDark } = useTheme()

const now = new Date()
const selectedYear = ref(now.getFullYear())
const selectedMonth = ref(now.getMonth())

const monthLabel = computed(() =>
  new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(
    new Date(selectedYear.value, selectedMonth.value, 1)
  )
)

function shiftMonth(delta: number) {
  const d = new Date(selectedYear.value, selectedMonth.value + delta, 1)
  selectedYear.value = d.getFullYear()
  selectedMonth.value = d.getMonth()
}

const monthTransactions = computed(() =>
  transactionsStore.getMonthTransactions(selectedYear.value, selectedMonth.value)
)

const prevMonthTransactions = computed(() => {
  const d = new Date(selectedYear.value, selectedMonth.value - 1, 1)
  return transactionsStore.getMonthTransactions(d.getFullYear(), d.getMonth())
})

const monthIncome = computed(() =>
  monthTransactions.value.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
)

const monthExpense = computed(() =>
  monthTransactions.value.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
)

const monthSavings = computed(() => monthIncome.value - monthExpense.value)

const prevMonthNet = computed(() => {
  const inc = prevMonthTransactions.value.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const exp = prevMonthTransactions.value.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  return inc - exp
})

const trendPercent = computed(() => {
  if (prevMonthNet.value === 0) return monthSavings.value > 0 ? 100 : 0
  return Math.round(((monthSavings.value - prevMonthNet.value) / Math.abs(prevMonthNet.value)) * 100)
})

const monthlyBudget = computed(() => authStore.profile?.monthlyBudget ?? 0)
const budgetProgress = computed(() => {
  if (monthlyBudget.value <= 0) return 0
  return Math.min(Math.round((monthExpense.value / monthlyBudget.value) * 100), 100)
})
const rawBudgetPct = computed(() =>
  monthlyBudget.value > 0 ? Math.round((monthExpense.value / monthlyBudget.value) * 100) : 0
)

const budgetBarColor = computed(() => {
  if (rawBudgetPct.value >= 100) return 'bg-rose-500'
  if (rawBudgetPct.value >= 80) return 'bg-amber-500'
  return 'bg-gradient-to-r from-sky-500 to-blue-600'
})

const categoryBreakdown = computed(() => {
  const map = new Map<string, number>()
  for (const tx of monthTransactions.value) {
    if (tx.type !== 'expense') continue
    map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount)
  }
  const total = monthExpense.value || 1
  return Array.from(map.entries())
    .map(([categoryId, amount]) => {
      const cat = categoriesStore.getById(categoryId)
      return {
        id: categoryId,
        name: cat?.name ?? 'Lainnya',
        color: cat?.color ?? '#0ea5e9',
        amount,
        percent: (amount / total) * 100
      }
    })
    .sort((a, b) => b.amount - a.amount)
})

const weeklyChart = computed(() => {
  const days: Array<{ label: string; amount: number }> = []
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const end = start + 86400000
    const sum = transactionsStore.transactions
      .filter((t) => t.type === 'expense' && t.date >= start && t.date < end)
      .reduce((s, t) => s + t.amount, 0)
    days.push({ label: dayNames[d.getDay()], amount: sum })
  }
  return days
})

const aiInsight = computed(() => {
  const savingsRate =
    monthIncome.value > 0 ? ((monthIncome.value - monthExpense.value) / monthIncome.value) * 100 : 0
  return generateDashboardInsight({
    currency: authStore.profile?.currency ?? 'IDR',
    monthlyBudget: monthlyBudget.value,
    totalIncome: monthIncome.value,
    totalExpense: monthExpense.value,
    balance: transactionsStore.totalBalance,
    savingsRate,
    topCategories: categoryBreakdown.value,
    weeklySpending: weeklyChart.value,
    formatMoney: format
  })
})

const recentTransactions = computed(() => monthTransactions.value.slice(0, 5))

function formatShortDate(ts: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(ts))
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <RouterLink to="/settings" class="shrink-0">
          <UserAvatar
            :avatar="authStore.profile?.avatar"
            :name="authStore.profile?.name"
            size-class="w-11 h-11"
            text-class="text-xl"
          />
        </RouterLink>
        <div class="min-w-0">
          <p class="text-xs font-medium text-slate-600 dark:text-sky-200/75">Halo,</p>
          <h1 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
            {{ authStore.profile?.name ?? 'Pengguna' }}
          </h1>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="toggleDark()"
          aria-label="Ubah tema"
          class="w-11 h-11 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md border border-sky-100 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-white hover:bg-white dark:hover:bg-white/20 transition cursor-pointer"
        >
          <Sun v-if="isDark" class="w-5 h-5" />
          <Moon v-else class="w-5 h-5" />
        </button>

        <RouterLink
          to="/ai"
          aria-label="Asisten AI"
          class="w-11 h-11 rounded-full bg-white/85 dark:bg-white/10 backdrop-blur-md border border-sky-100 dark:border-white/15 flex items-center justify-center text-sky-600 dark:text-sky-300 hover:bg-white dark:hover:bg-white/20 transition"
        >
          <Sparkles class="w-5 h-5" />
        </RouterLink>
      </div>
    </header>

    <div v-if="transactionsStore.loading && transactionsStore.transactions.length === 0" class="space-y-4">
      <SkeletonBlock height="h-44" />
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SkeletonBlock height="h-56" />
        <SkeletonBlock height="h-56" />
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
      <GlassCard class="md:col-span-2 lg:col-span-7 flex flex-col justify-between" padding="p-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-xs font-bold text-slate-500 dark:text-sky-200/75">
              Total Saldo
            </p>
            <p class="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1 tabular-nums">
              <AnimatedCounter :value="transactionsStore.totalBalance" />
            </p>
          </div>

          <div class="flex items-center gap-1 bg-sky-50/90 dark:bg-white/10 rounded-full p-1 border border-sky-100 dark:border-white/15">
            <button
              type="button"
              @click="shiftMonth(-1)"
              aria-label="Bulan sebelumnya"
              class="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>
            <span class="px-2 text-xs font-bold text-slate-800 dark:text-white capitalize whitespace-nowrap">
              {{ monthLabel }}
            </span>
            <button
              type="button"
              @click="shiftMonth(1)"
              aria-label="Bulan berikutnya"
              class="w-10 h-10 rounded-full flex items-center justify-center text-slate-700 dark:text-white hover:bg-white dark:hover:bg-white/10 cursor-pointer"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div class="mt-3 inline-flex items-center gap-1.5 text-xs font-bold">
          <span
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full tabular-nums"
            :class="
              trendPercent >= 0
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
            "
          >
            <TrendingUp v-if="trendPercent >= 0" class="w-3.5 h-3.5" />
            <TrendingDown v-else class="w-3.5 h-3.5" />
            {{ trendPercent >= 0 ? '+' : '' }}{{ trendPercent }}% dibanding bulan lalu
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2.5 mt-5">
          <div class="rounded-2xl p-3 bg-sky-50/80 dark:bg-white/10 border border-sky-100 dark:border-white/10">
            <div class="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-300">
              <ArrowDownLeft class="w-4 h-4 shrink-0" />
              <span class="text-[11px] font-bold truncate">Pemasukan</span>
            </div>
            <p class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mt-1 truncate tabular-nums">
              {{ format(monthIncome) }}
            </p>
          </div>

          <div class="rounded-2xl p-3 bg-sky-50/80 dark:bg-white/10 border border-sky-100 dark:border-white/10">
            <div class="flex items-center gap-1.5 text-rose-600 dark:text-rose-300">
              <ArrowUpRight class="w-4 h-4 shrink-0" />
              <span class="text-[11px] font-bold truncate">Pengeluaran</span>
            </div>
            <p class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mt-1 truncate tabular-nums">
              {{ format(monthExpense) }}
            </p>
          </div>

          <div class="rounded-2xl p-3 bg-sky-50/80 dark:bg-white/10 border border-sky-100 dark:border-white/10">
            <div class="flex items-center gap-1.5 text-sky-600 dark:text-sky-300">
              <PiggyBank class="w-4 h-4 shrink-0" />
              <span class="text-[11px] font-bold truncate">Tabungan</span>
            </div>
            <p class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white mt-1 truncate tabular-nums">
              {{ format(monthSavings) }}
            </p>
          </div>
        </div>
      </GlassCard>

      <div class="md:col-span-2 lg:col-span-5 flex flex-col gap-5">
        <RouterLink to="/ai" class="block group">
          <div
            class="rounded-[28px] p-5 bg-gradient-to-br from-[#071a33] via-[#0c2d57] to-[#0ea5e9] text-white shadow-xl shadow-sky-900/20 border border-white/20 flex items-center gap-4 transition group-hover:-translate-y-0.5"
          >
            <AiOrb size="md" />
            <div class="min-w-0 flex-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-sky-200">
                  Asisten AI Keuangan
                </span>
                <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/15 whitespace-nowrap">
                  Tanya AI
                </span>
              </div>
              <p class="text-xs sm:text-sm font-semibold leading-snug mt-1.5 text-white/95 line-clamp-3">
                {{ aiInsight }}
              </p>
            </div>
          </div>
        </RouterLink>

        <GlassCard padding="p-5">
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <div>
              <p class="text-xs font-bold text-slate-500 dark:text-sky-200/75">
                Anggaran Bulanan
              </p>
              <p class="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                <template v-if="monthlyBudget > 0">
                  {{ format(monthExpense) }} / {{ format(monthlyBudget) }}
                </template>
                <template v-else>Belum diatur</template>
              </p>
            </div>
            <span
              v-if="monthlyBudget > 0"
              class="px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums"
              :class="
                rawBudgetPct >= 100
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  : rawBudgetPct >= 80
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
              "
            >
              {{ rawBudgetPct }}%
            </span>
          </div>

          <div class="w-full h-3 rounded-full bg-sky-100 dark:bg-white/10 overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-500"
              :class="budgetBarColor"
              :style="{ width: `${budgetProgress}%` }"
            />
          </div>

          <p
            v-if="monthlyBudget <= 0"
            class="text-[11px] text-slate-500 dark:text-sky-200/75 mt-2"
          >
            Atur batas anggaran bulanan di
            <RouterLink to="/settings" class="text-sky-600 dark:text-sky-300 font-bold underline">
              Pengaturan
            </RouterLink>
            untuk memantau batas belanja.
          </p>
        </GlassCard>
      </div>

      <GlassCard class="lg:col-span-5" padding="p-5">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">Pengeluaran per Kategori</h2>
          <RouterLink to="/stats" class="text-xs font-bold text-sky-600 dark:text-sky-300 hover:underline">
            Detail
          </RouterLink>
        </div>

        <template v-if="categoryBreakdown.length > 0">
          <DonutChart
            :labels="categoryBreakdown.slice(0, 6).map((c) => c.name)"
            :values="categoryBreakdown.slice(0, 6).map((c) => c.amount)"
            :colors="categoryBreakdown.slice(0, 6).map((c) => c.color)"
          />
          <div class="grid grid-cols-2 gap-2 mt-4">
            <div
              v-for="cat in categoryBreakdown.slice(0, 4)"
              :key="cat.id"
              class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-sky-50/70 dark:bg-white/10 text-xs"
            >
              <div class="flex items-center gap-1.5 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: cat.color }" />
                <span class="truncate font-semibold text-slate-700 dark:text-slate-100">{{ cat.name }}</span>
              </div>
              <span class="font-bold text-slate-900 dark:text-white tabular-nums">{{ Math.round(cat.percent) }}%</span>
            </div>
          </div>
        </template>

        <div v-else class="h-52 flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-sky-200/75">
          <p>Belum ada pengeluaran pada bulan ini.</p>
        </div>
      </GlassCard>

      <GlassCard class="lg:col-span-7" padding="p-5">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">Aktivitas 7 Hari Terakhir</h2>
          <span class="text-xs font-semibold text-slate-500 dark:text-sky-200/75">Pengeluaran Harian</span>
        </div>
        <WeeklyBarChart
          :labels="weeklyChart.map((d) => d.label)"
          :values="weeklyChart.map((d) => d.amount)"
        />
      </GlassCard>

      <GlassCard class="md:col-span-2 lg:col-span-12" padding="p-5">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">Transaksi Terbaru</h2>
          <RouterLink
            to="/transactions"
            class="text-xs font-bold text-sky-600 dark:text-sky-300 hover:underline"
          >
            Lihat Semua
          </RouterLink>
        </div>

        <div v-if="recentTransactions.length > 0" class="space-y-2.5">
          <button
            v-for="tx in recentTransactions"
            :key="tx.id"
            type="button"
            @click="emit('editTransaction', tx)"
            class="w-full min-h-[58px] p-3 rounded-2xl bg-sky-50/70 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-sky-100 dark:border-white/10 flex items-center justify-between gap-3 text-left transition cursor-pointer"
          >
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm"
                :style="{ backgroundColor: categoriesStore.getById(tx.categoryId)?.color ?? '#0ea5e9' }"
              >
                <ArrowLeftRight v-if="tx.type === 'transfer'" class="w-5 h-5" />
                <CategoryIcon v-else :name="categoriesStore.getById(tx.categoryId)?.icon" />
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <p class="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {{ tx.note || categoriesStore.getById(tx.categoryId)?.name || 'Transaksi' }}
                  </p>
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                    :class="
                      tx.type === 'income'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : tx.type === 'transfer'
                          ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    "
                  >
                    {{ tx.type === 'income' ? 'Pemasukan' : tx.type === 'transfer' ? 'Transfer' : 'Pengeluaran' }}
                  </span>
                </div>
                <p class="text-[11px] text-slate-500 dark:text-sky-200/75 mt-0.5">
                  {{ categoriesStore.getById(tx.categoryId)?.name ?? 'Kategori' }} · {{ formatShortDate(tx.date) }}
                </p>
              </div>
            </div>

            <p
              class="text-sm font-extrabold shrink-0 tabular-nums"
              :class="
                tx.type === 'income'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : tx.type === 'transfer'
                    ? 'text-sky-600 dark:text-sky-300'
                    : 'text-rose-600 dark:text-rose-400'
              "
            >
              {{ tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '' }}{{ format(tx.amount) }}
            </p>
          </button>
        </div>

        <div v-else class="py-8 text-center space-y-3">
          <p class="text-sm font-semibold text-slate-500 dark:text-sky-200/75">
            Belum ada transaksi tercatat bulan ini.
          </p>
          <button
            type="button"
            @click="emit('openAdd')"
            class="min-h-11 px-5 rounded-full bg-sky-600 text-white text-xs font-bold shadow-md shadow-sky-500/25 cursor-pointer"
          >
            + Catat Transaksi Pertama
          </button>
        </div>
      </GlassCard>
    </div>
  </div>
</template>
