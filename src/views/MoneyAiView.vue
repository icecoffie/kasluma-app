<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { SendHorizontal, Sparkles } from 'lucide-vue-next'
import AiOrb from '@/components/AiOrb.vue'
import GlassCard from '@/components/GlassCard.vue'
import DonutChart from '@/components/DonutChart.vue'
import WeeklyBarChart from '@/components/WeeklyBarChart.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useTransactionsStore } from '@/stores/transactions'
import { useCurrency } from '@/composables/useCurrency'
import { aiEngine } from '@/lib/aiEngine'
import type { AiChatMessage, AiFinancialContext } from '@/types'

const authStore = useAuthStore()
const categoriesStore = useCategoriesStore()
const transactionsStore = useTransactionsStore()
const { format } = useCurrency()

const input = ref('')
const thinking = ref(false)
const chatContainer = ref<HTMLElement | null>(null)

const messages = ref<AiChatMessage[]>([
  {
    id: 'welcome',
    role: 'assistant',
    timestamp: Date.now(),
    text: 'Halo! Saya asisten keuangan AI Anda. Pilih topik cepat di bawah atau tanyakan kondisi anggaran dan pengeluaran bulan ini.'
  }
])

const suggestions = ['Perencana Anggaran', 'Pelacak Target', 'Analisis Pengeluaran']

const financialContext = computed<AiFinancialContext>(() => {
  const now = new Date()
  const monthTxs = transactionsStore.getMonthTransactions(now.getFullYear(), now.getMonth())
  const totalIncome = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const savingsRate = totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0

  const catMap = new Map<string, number>()
  for (const tx of monthTxs) {
    if (tx.type !== 'expense') continue
    catMap.set(tx.categoryId, (catMap.get(tx.categoryId) ?? 0) + tx.amount)
  }

  const topCategories = Array.from(catMap.entries())
    .map(([id, amount]) => {
      const c = categoriesStore.getById(id)
      return {
        name: c?.name ?? 'Lainnya',
        amount,
        color: c?.color ?? '#0ea5e9',
        percent: totalExpense > 0 ? (amount / totalExpense) * 100 : 0
      }
    })
    .sort((a, b) => b.amount - a.amount)

  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
  const weeklySpending: Array<{ label: string; amount: number }> = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const end = start + 86400000
    const amount = transactionsStore.transactions
      .filter((t) => t.type === 'expense' && t.date >= start && t.date < end)
      .reduce((s, t) => s + t.amount, 0)
    weeklySpending.push({ label: dayNames[d.getDay()], amount })
  }

  return {
    currency: authStore.profile?.currency ?? 'IDR',
    monthlyBudget: authStore.profile?.monthlyBudget ?? 0,
    totalIncome,
    totalExpense,
    balance: transactionsStore.totalBalance,
    savingsRate,
    topCategories,
    weeklySpending,
    formatMoney: format
  }
})

async function scrollBottom() {
  await nextTick()
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight
  }
}

async function sendPrompt(textToSend?: string) {
  const prompt = (textToSend ?? input.value).trim()
  if (!prompt || thinking.value) return
  if (!textToSend) input.value = ''

  messages.value.push({
    id: `u-${Date.now()}`,
    role: 'user',
    text: prompt,
    timestamp: Date.now()
  })
  await scrollBottom()

  thinking.value = true
  try {
    const reply = await aiEngine.generateReply(prompt, financialContext.value)
    messages.value.push(reply)
  } finally {
    thinking.value = false
    await scrollBottom()
  }
}
</script>

<template>
  <div class="flex flex-col h-[calc(100dvh-9rem)] lg:h-[calc(100dvh-4rem)] space-y-4">
    <GlassCard padding="p-4 sm:p-5" class="flex items-center gap-4 shrink-0">
      <AiOrb size="md" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5">
          <Sparkles class="w-4 h-4 text-sky-600 dark:text-sky-300" />
          <h1 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Money AI</h1>
        </div>
        <p class="text-xs text-slate-600 dark:text-sky-200/80 mt-0.5">
          Wawasan langsung dari data transaksi Anda secara real-time
        </p>
      </div>
    </GlassCard>

    <div class="flex gap-2 overflow-x-auto no-scrollbar shrink-0">
      <button
        v-for="chip in suggestions"
        :key="chip"
        type="button"
        @click="sendPrompt(chip)"
        class="min-h-11 px-4 rounded-full bg-white/85 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-xs font-bold text-sky-700 dark:text-sky-200 whitespace-nowrap hover:bg-sky-600 hover:text-white transition cursor-pointer"
      >
        {{ chip }}
      </button>
    </div>

    <div ref="chatContainer" class="flex-1 overflow-y-auto no-scrollbar space-y-3 pr-1">
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="flex"
        :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
      >
        <div
          class="max-w-[88%] sm:max-w-[75%] rounded-3xl p-4 space-y-3"
          :class="
            msg.role === 'user'
              ? 'bg-[#071a33] dark:bg-sky-500 text-white rounded-br-lg'
              : 'bg-white/90 dark:bg-[#0b2342]/85 backdrop-blur-xl border border-sky-100 dark:border-white/15 text-slate-800 dark:text-slate-100 rounded-bl-lg'
          "
        >
          <p class="text-xs sm:text-sm leading-relaxed font-medium">{{ msg.text }}</p>

          <div
            v-if="msg.chart"
            class="rounded-2xl p-3.5 bg-sky-50/75 dark:bg-[#061529]/85 border border-sky-100 dark:border-white/15"
          >
            <p class="text-xs font-extrabold text-slate-800 dark:text-white mb-2">
              {{ msg.chart.title }}
            </p>
            <DonutChart
              v-if="msg.chart.kind === 'donut'"
              :labels="msg.chart.labels"
              :values="msg.chart.values"
              :colors="msg.chart.colors"
            />
            <WeeklyBarChart
              v-else
              :labels="msg.chart.labels"
              :values="msg.chart.values"
            />
          </div>
        </div>
      </div>

      <div v-if="thinking" class="flex justify-start">
        <div class="px-4 py-3 rounded-3xl bg-white/80 dark:bg-white/10 text-xs font-semibold text-slate-500 dark:text-sky-200 animate-pulse">
          Menganalisis data keuangan Anda...
        </div>
      </div>
    </div>

    <form
      @submit.prevent="sendPrompt()"
      class="shrink-0 flex items-center gap-2 p-2 rounded-full bg-white/90 dark:bg-[#0b2342]/90 backdrop-blur-xl border border-sky-100 dark:border-white/15 shadow-lg"
    >
      <input
        v-model="input"
        type="text"
        placeholder="Tanya soal anggaran, tabungan, atau kategori boros..."
        class="flex-1 min-h-11 bg-transparent px-4 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
      />
      <button
        type="submit"
        :disabled="thinking || !input.trim()"
        aria-label="Kirim pesan"
        class="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-500 to-blue-600 text-white flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
      >
        <SendHorizontal class="w-5 h-5" />
      </button>
    </form>
  </div>
</template>
