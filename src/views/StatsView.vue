<script setup lang="ts">
import { ref, computed } from 'vue'
import { Flame, CalendarDays, Percent } from 'lucide-vue-next'
import GlassCard from '@/components/GlassCard.vue'
import WeeklyBarChart from '@/components/WeeklyBarChart.vue'
import CategoryIcon from '@/components/CategoryIcon.vue'
import { useCategoriesStore } from '@/stores/categories'
import { useTransactionsStore } from '@/stores/transactions'
import { useCurrency } from '@/composables/useCurrency'

type Period = 'week' | 'month' | 'year'

const categoriesStore = useCategoriesStore()
const transactionsStore = useTransactionsStore()
const { format } = useCurrency()

const period = ref<Period>('month')

const rangeInfo = computed(() => {
  const now = new Date()
  if (period.value === 'week') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
    return { start, days: 7 }
  }
  if (period.value === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    return { start, days: Math.max(now.getDate(), 1) }
  }
  const start = new Date(now.getFullYear(), 0, 1).getTime()
  const dayOfYear = Math.max(Math.ceil((now.getTime() - start) / 86400000), 1)
  return { start, days: dayOfYear }
})

const scopedTransactions = computed(() =>
  transactionsStore.transactions.filter((tx) => tx.date >= rangeInfo.value.start)
)

const totalIncome = computed(() =>
  scopedTransactions.value.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
)

const totalExpense = computed(() =>
  scopedTransactions.value.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
)

const averageDailyExpense = computed(() => totalExpense.value / rangeInfo.value.days)

const savingsRate = computed(() => {
  if (totalIncome.value <= 0) return 0
  return ((totalIncome.value - totalExpense.value) / totalIncome.value) * 100
})

const biggestExpense = computed(() => {
  const expenses = scopedTransactions.value.filter((t) => t.type === 'expense')
  if (expenses.length === 0) return null
  return expenses.reduce((max, cur) => (cur.amount > max.amount ? cur : max), expenses[0])
})

const topCategories = computed(() => {
  const map = new Map<string, number>()
  for (const tx of scopedTransactions.value) {
    if (tx.type !== 'expense') continue
    map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount)
  }
  const total = totalExpense.value || 1
  return Array.from(map.entries())
    .map(([id, amount]) => {
      const cat = categoriesStore.getById(id)
      return {
        id,
        name: cat?.name ?? 'Lainnya',
        icon: cat?.icon ?? 'MoreHorizontal',
        color: cat?.color ?? '#0ea5e9',
        amount,
        percent: (amount / total) * 100
      }
    })
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)
})

const comparisonBuckets = computed(() => {
  if (period.value === 'year') {
    const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    const inc = new Array(12).fill(0)
    const exp = new Array(12).fill(0)
    for (const tx of scopedTransactions.value) {
      const m = new Date(tx.date).getMonth()
      if (tx.type === 'income') inc[m] += tx.amount
      if (tx.type === 'expense') exp[m] += tx.amount
    }
    return { labels, inc, exp }
  }

  if (period.value === 'month') {
    const labels = ['Minggu 1', 'Minggu 2', 'Minggu 3', 'Minggu 4+']
    const inc = [0, 0, 0, 0]
    const exp = [0, 0, 0, 0]
    for (const tx of scopedTransactions.value) {
      const idx = Math.min(Math.floor((new Date(tx.date).getDate() - 1) / 7), 3)
      if (tx.type === 'income') inc[idx] += tx.amount
      if (tx.type === 'expense') exp[idx] += tx.amount
    }
    return { labels, inc, exp }
  }

  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  const labels: string[] = []
  const inc: number[] = []
  const exp: number[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const end = start + 86400000
    labels.push(dayNames[d.getDay()])
    inc.push(
      scopedTransactions.value
        .filter((t) => t.type === 'income' && t.date >= start && t.date < end)
        .reduce((s, t) => s + t.amount, 0)
    )
    exp.push(
      scopedTransactions.value
        .filter((t) => t.type === 'expense' && t.date >= start && t.date < end)
        .reduce((s, t) => s + t.amount, 0)
    )
  }
  return { labels, inc, exp }
})
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">Statistik Keuangan</h1>
        <p class="text-xs text-slate-600 dark:text-sky-200/75">Analisis performa pemasukan dan pengeluaran Anda</p>
      </div>

      <div class="flex p-1 rounded-2xl bg-white/85 dark:bg-white/10 border border-sky-100 dark:border-white/15">
        <button
          v-for="item in [
            { key: 'week', label: 'Minggu' },
            { key: 'month', label: 'Bulan' },
            { key: 'year', label: 'Tahun' }
          ]"
          :key="item.key"
          type="button"
          @click="period = item.key as Period"
          class="min-h-10 px-4 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer"
          :class="
            period === item.key
              ? 'bg-[#071a33] dark:bg-sky-500 text-white shadow'
              : 'text-slate-600 dark:text-slate-200'
          "
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <GlassCard padding="p-5">
        <div class="flex items-center gap-2 text-rose-600 dark:text-rose-400">
          <Flame class="w-4 h-4" />
          <span class="text-xs font-bold">Pengeluaran Terbesar</span>
        </div>
        <p class="text-xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
          {{ biggestExpense ? format(biggestExpense.amount) : format(0) }}
        </p>
        <p class="text-xs text-slate-500 dark:text-sky-200/75 mt-1 truncate">
          {{
            biggestExpense
              ? biggestExpense.note || categoriesStore.getById(biggestExpense.categoryId)?.name
              : 'Belum ada data'
          }}
        </p>
      </GlassCard>

      <GlassCard padding="p-5">
        <div class="flex items-center gap-2 text-sky-600 dark:text-sky-300">
          <CalendarDays class="w-4 h-4" />
          <span class="text-xs font-bold">Rata-rata Harian</span>
        </div>
        <p class="text-xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
          {{ format(averageDailyExpense) }}
        </p>
        <p class="text-xs text-slate-500 dark:text-sky-200/75 mt-1">Per hari dalam periode terpilih</p>
      </GlassCard>

      <GlassCard padding="p-5">
        <div class="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
          <Percent class="w-4 h-4" />
          <span class="text-xs font-bold">Rasio Tabungan</span>
        </div>
        <p class="text-xl font-extrabold text-slate-900 dark:text-white mt-2 tabular-nums">
          {{ savingsRate.toFixed(1) }}%
        </p>
        <p class="text-xs text-slate-500 dark:text-sky-200/75 mt-1 tabular-nums">
          Pemasukan {{ format(totalIncome) }} · Keluar {{ format(totalExpense) }}
        </p>
      </GlassCard>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <GlassCard class="lg:col-span-7" padding="p-5">
        <h2 class="text-sm font-extrabold text-slate-900 dark:text-white mb-3">Pemasukan vs Pengeluaran</h2>
        <WeeklyBarChart
          :labels="comparisonBuckets.labels"
          :values="comparisonBuckets.exp"
          :secondary-values="comparisonBuckets.inc"
          primary-label="Pengeluaran"
          secondary-label="Pemasukan"
        />
      </GlassCard>

      <GlassCard class="lg:col-span-5" padding="p-5">
        <h2 class="text-sm font-extrabold text-slate-900 dark:text-white mb-4">Top 5 Kategori Pengeluaran</h2>
        <div v-if="topCategories.length > 0" class="space-y-3.5">
          <div v-for="cat in topCategories" :key="cat.id" class="space-y-1.5">
            <div class="flex items-center justify-between text-xs gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span
                  class="w-7 h-7 rounded-xl flex items-center justify-center text-white shrink-0"
                  :style="{ backgroundColor: cat.color }"
                >
                  <CategoryIcon :name="cat.icon" size-class="w-3.5 h-3.5" />
                </span>
                <span class="font-bold text-slate-800 dark:text-slate-100 truncate">{{ cat.name }}</span>
              </div>
              <span class="font-extrabold text-slate-900 dark:text-white shrink-0 tabular-nums">
                {{ format(cat.amount) }} ({{ Math.round(cat.percent) }}%)
              </span>
            </div>
            <div class="w-full h-2 rounded-full bg-sky-100 dark:bg-white/10 overflow-hidden">
              <div
                class="h-full rounded-full"
                :style="{ width: `${cat.percent}%`, backgroundColor: cat.color }"
              />
            </div>
          </div>
        </div>
        <div v-else class="py-12 text-center text-xs text-slate-500 dark:text-sky-200/75">
          Belum ada data kategori pada periode ini.
        </div>
      </GlassCard>
    </div>
  </div>
</template>
