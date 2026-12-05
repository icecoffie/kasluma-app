<script setup lang="ts">
import { ref, computed } from 'vue'
import { Search, Trash2, Pencil, ArrowLeftRight, Inbox } from 'lucide-vue-next'
import GlassCard from '@/components/GlassCard.vue'
import CategoryIcon from '@/components/CategoryIcon.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useTransactionsStore } from '@/stores/transactions'
import { useCurrency } from '@/composables/useCurrency'
import type { Transaction, TransactionType } from '@/types'

const emit = defineEmits<{
  editTransaction: [tx: Transaction]
  openAdd: []
}>()

const authStore = useAuthStore()
const categoriesStore = useCategoriesStore()
const transactionsStore = useTransactionsStore()
const { format } = useCurrency()

const searchQuery = ref('')
const typeFilter = ref<'all' | TransactionType>('all')
const categoryFilter = ref<string>('all')
const monthFilter = ref<string>('all')
const swipedId = ref<string | null>(null)
let touchStartX = 0

const availableMonths = computed(() => {
  const map = new Map<string, string>()
  for (const tx of transactionsStore.transactions) {
    const d = new Date(tx.date)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    if (!map.has(key)) {
      map.set(
        key,
        new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(d)
      )
    }
  }
  return Array.from(map.entries()).map(([key, label]) => ({ key, label }))
})

const filteredTransactions = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return transactionsStore.transactions.filter((tx) => {
    if (typeFilter.value !== 'all' && tx.type !== typeFilter.value) return false
    if (categoryFilter.value !== 'all' && tx.categoryId !== categoryFilter.value) return false
    if (monthFilter.value !== 'all') {
      const d = new Date(tx.date)
      const key = `${d.getFullYear()}-${d.getMonth()}`
      if (key !== monthFilter.value) return false
    }
    if (q) {
      const catName = categoriesStore.getById(tx.categoryId)?.name.toLowerCase() ?? ''
      return tx.note.toLowerCase().includes(q) || catName.includes(q)
    }
    return true
  })
})

const groupedByDay = computed(() => {
  const groups = new Map<string, { label: string; items: Transaction[] }>()
  const todayStr = new Date().toDateString()
  const yestDate = new Date()
  yestDate.setDate(yestDate.getDate() - 1)
  const yestStr = yestDate.toDateString()

  for (const tx of filteredTransactions.value) {
    const d = new Date(tx.date)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    let label = new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(d)

    if (d.toDateString() === todayStr) label = 'Hari Ini'
    else if (d.toDateString() === yestStr) label = 'Kemarin'

    if (!groups.has(key)) groups.set(key, { label, items: [] })
    groups.get(key)!.items.push(tx)
  }

  return Array.from(groups.values())
})

function onTouchStart(e: TouchEvent) {
  touchStartX = e.touches[0].clientX
}

function onTouchEnd(e: TouchEvent, id: string) {
  const diff = touchStartX - e.changedTouches[0].clientX
  if (diff > 55) {
    swipedId.value = id
  } else if (diff < -35 && swipedId.value === id) {
    swipedId.value = null
  }
}

async function handleDelete(id: string) {
  const uid = authStore.user?.uid
  if (!uid) return
  await transactionsStore.deleteTransaction(uid, id)
  if (swipedId.value === id) swipedId.value = null
}

function formatTime(ts: number): string {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts))
}

function formatDateFull(ts: number): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(ts))
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">Riwayat Transaksi</h1>
        <p class="text-xs text-slate-600 dark:text-sky-200/75">
          Geser ke kiri pada kartu seluler untuk hapus, ketuk untuk ubah
        </p>
      </div>
    </div>

    <GlassCard padding="p-4" class="space-y-3">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div class="relative md:col-span-4">
          <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari catatan atau kategori..."
            class="w-full min-h-11 pl-10 pr-4 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div class="md:col-span-2">
          <select
            v-model="monthFilter"
            class="w-full min-h-11 px-3 rounded-2xl bg-white/90 dark:bg-[#0d2747] border border-sky-100 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white focus:outline-none"
          >
            <option value="all">Semua Bulan</option>
            <option v-for="m in availableMonths" :key="m.key" :value="m.key">
              {{ m.label }}
            </option>
          </select>
        </div>

        <div class="md:col-span-2">
          <select
            v-model="categoryFilter"
            class="w-full min-h-11 px-3 rounded-2xl bg-white/90 dark:bg-[#0d2747] border border-sky-100 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white focus:outline-none"
          >
            <option value="all">Semua Kategori</option>
            <option v-for="cat in categoriesStore.categories" :key="cat.id" :value="cat.id">
              {{ cat.name }}
            </option>
          </select>
        </div>

        <div class="md:col-span-4 flex gap-1.5 overflow-x-auto no-scrollbar">
          <button
            v-for="t in [
              { key: 'all', label: 'Semua' },
              { key: 'expense', label: 'Keluar' },
              { key: 'income', label: 'Masuk' },
              { key: 'transfer', label: 'Transfer' }
            ]"
            :key="t.key"
            type="button"
            @click="typeFilter = t.key as 'all' | TransactionType"
            class="flex-1 min-h-11 px-3 rounded-2xl text-xs font-bold whitespace-nowrap transition cursor-pointer"
            :class="
              typeFilter === t.key
                ? 'bg-[#071a33] dark:bg-sky-500 text-white'
                : 'bg-sky-50/90 dark:bg-white/10 text-slate-700 dark:text-slate-200'
            "
          >
            {{ t.label }}
          </button>
        </div>
      </div>
    </GlassCard>

    <div v-if="transactionsStore.loading && transactionsStore.transactions.length === 0" class="space-y-3">
      <SkeletonBlock height="h-20" />
      <SkeletonBlock height="h-20" />
      <SkeletonBlock height="h-20" />
    </div>

    <template v-else-if="filteredTransactions.length > 0">
      <div class="lg:hidden space-y-5">
        <div v-for="group in groupedByDay" :key="group.label" class="space-y-2.5">
          <h2 class="text-xs font-extrabold text-slate-600 dark:text-sky-200/80 px-1">
            {{ group.label }}
          </h2>

          <div
            v-for="tx in group.items"
            :key="tx.id"
            class="relative overflow-hidden rounded-3xl"
            @touchstart.passive="onTouchStart"
            @touchend.passive="(e) => onTouchEnd(e, tx.id)"
          >
            <div class="absolute inset-y-0 right-0 flex items-center pr-3 bg-rose-500 rounded-3xl">
              <button
                type="button"
                @click="handleDelete(tx.id)"
                class="min-w-12 min-h-11 flex items-center justify-center text-white font-bold text-xs gap-1 px-3 cursor-pointer"
              >
                <Trash2 class="w-4 h-4" />
                <span>Hapus</span>
              </button>
            </div>

            <div
              @click="swipedId === tx.id ? (swipedId = null) : emit('editTransaction', tx)"
              class="relative z-10 p-3.5 rounded-3xl bg-white/90 dark:bg-[#0b2342]/95 backdrop-blur-xl border border-sky-100 dark:border-white/15 flex items-center justify-between gap-3 transition-transform duration-200 cursor-pointer"
              :class="swipedId === tx.id ? '-translate-x-24' : 'translate-x-0'"
            >
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0"
                  :style="{ backgroundColor: categoriesStore.getById(tx.categoryId)?.color ?? '#0ea5e9' }"
                >
                  <ArrowLeftRight v-if="tx.type === 'transfer'" class="w-5 h-5" />
                  <CategoryIcon v-else :name="categoriesStore.getById(tx.categoryId)?.icon" />
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {{ tx.note || categoriesStore.getById(tx.categoryId)?.name || 'Transaksi' }}
                  </p>
                  <p class="text-[11px] text-slate-500 dark:text-sky-200/75">
                    {{ categoriesStore.getById(tx.categoryId)?.name ?? 'Kategori' }} · {{ formatTime(tx.date) }}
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
            </div>
          </div>
        </div>
      </div>

      <GlassCard class="hidden lg:block overflow-hidden" padding="p-0">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-sky-100 dark:border-white/15 text-xs text-slate-500 dark:text-sky-200/80">
              <th class="py-4 px-5 font-bold">Tanggal</th>
              <th class="py-4 px-5 font-bold">Kategori & Catatan</th>
              <th class="py-4 px-5 font-bold">Tipe</th>
              <th class="py-4 px-5 font-bold text-right">Nominal</th>
              <th class="py-4 px-5 font-bold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-sky-100/70 dark:divide-white/10 text-sm">
            <tr
              v-for="tx in filteredTransactions"
              :key="tx.id"
              class="hover:bg-sky-50/60 dark:hover:bg-white/5 transition"
            >
              <td class="py-3.5 px-5 text-xs font-medium text-slate-600 dark:text-slate-200 whitespace-nowrap tabular-nums">
                {{ formatDateFull(tx.date) }}
              </td>
              <td class="py-3.5 px-5">
                <div class="flex items-center gap-3">
                  <span
                    class="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                    :style="{ backgroundColor: categoriesStore.getById(tx.categoryId)?.color ?? '#0ea5e9' }"
                  >
                    <CategoryIcon :name="categoriesStore.getById(tx.categoryId)?.icon" size-class="w-4 h-4" />
                  </span>
                  <div>
                    <p class="font-bold text-slate-900 dark:text-white">
                      {{ tx.note || categoriesStore.getById(tx.categoryId)?.name }}
                    </p>
                    <p class="text-xs text-slate-500 dark:text-sky-200/70">
                      {{ categoriesStore.getById(tx.categoryId)?.name }}
                    </p>
                  </div>
                </div>
              </td>
              <td class="py-3.5 px-5">
                <span
                  class="px-2.5 py-1 rounded-full text-xs font-bold"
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
              </td>
              <td
                class="py-3.5 px-5 text-right font-extrabold whitespace-nowrap tabular-nums"
                :class="
                  tx.type === 'income'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : tx.type === 'transfer'
                      ? 'text-sky-600 dark:text-sky-300'
                      : 'text-rose-600 dark:text-rose-400'
                "
              >
                {{ tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '' }}{{ format(tx.amount) }}
              </td>
              <td class="py-3.5 px-5 text-right whitespace-nowrap">
                <button
                  type="button"
                  @click="emit('editTransaction', tx)"
                  aria-label="Edit transaksi"
                  class="p-2.5 rounded-xl hover:bg-sky-500/15 text-slate-600 dark:text-slate-200 hover:text-sky-600 cursor-pointer"
                >
                  <Pencil class="w-4 h-4" />
                </button>
                <button
                  type="button"
                  @click="handleDelete(tx.id)"
                  aria-label="Hapus transaksi"
                  class="p-2.5 rounded-xl hover:bg-rose-500/15 text-slate-600 dark:text-slate-200 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </GlassCard>
    </template>

    <GlassCard v-else padding="p-10" class="text-center space-y-3">
      <div class="w-14 h-14 mx-auto rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300 flex items-center justify-center">
        <Inbox class="w-7 h-7" />
      </div>
      <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Tidak Ada Transaksi</h3>
      <p class="text-xs text-slate-500 dark:text-sky-200/75 max-w-xs mx-auto">
        Belum ada catatan yang cocok dengan filter Anda, atau Anda belum mulai mencatat.
      </p>
      <button
        type="button"
        @click="emit('openAdd')"
        class="min-h-11 px-5 rounded-full bg-sky-600 text-white text-xs font-bold shadow cursor-pointer"
      >
        + Tambah Transaksi
      </button>
    </GlassCard>
  </div>
</template>
