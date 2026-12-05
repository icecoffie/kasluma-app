<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { motion, AnimatePresence } from 'motion-v'
import { X, Check, ShieldAlert, Calendar } from 'lucide-vue-next'
import CategoryIcon from './CategoryIcon.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useTransactionsStore } from '@/stores/transactions'
import { useCurrency } from '@/composables/useCurrency'
import type { Transaction, TransactionType } from '@/types'

const props = defineProps<{
  open: boolean
  transaction: Transaction | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const authStore = useAuthStore()
const categoriesStore = useCategoriesStore()
const transactionsStore = useTransactionsStore()
const { meta, format, formatCompactChip } = useCurrency()

const txType = ref<TransactionType>('expense')
const amountInput = ref('')
const selectedCategoryId = ref('')
const dateTimeInput = ref('')
const note = ref('')
const addAdminFee = ref(false)
const adminFeeInput = ref('')
const formError = ref('')
const saving = ref(false)

const isEditing = computed(() => !!props.transaction)

const availableCategories = computed(() => {
  if (txType.value === 'income') return categoriesStore.incomeCategories
  return categoriesStore.expenseCategories
})

const parsedAmount = computed(() => {
  const digits = amountInput.value.replace(/[^\d.]/g, '')
  return Number(digits) || 0
})

const formattedLiveAmount = computed(() => format(parsedAmount.value))

function toLocalInputValue(ts: number): string {
  const d = new Date(ts)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

watch(
  () => props.open,
  (opened) => {
    if (!opened) return
    formError.value = ''
    if (props.transaction) {
      txType.value = props.transaction.type
      amountInput.value = String(props.transaction.amount)
      selectedCategoryId.value = props.transaction.categoryId
      dateTimeInput.value = toLocalInputValue(props.transaction.date)
      note.value = props.transaction.note
      addAdminFee.value = false
      adminFeeInput.value = String(meta.value.defaultAdminFee)
    } else {
      txType.value = 'expense'
      amountInput.value = ''
      selectedCategoryId.value = categoriesStore.expenseCategories[0]?.id ?? ''
      dateTimeInput.value = toLocalInputValue(Date.now())
      note.value = ''
      addAdminFee.value = false
      adminFeeInput.value = String(meta.value.defaultAdminFee)
    }
  }
)

watch(availableCategories, (list) => {
  if (!props.open) return
  if (list.length > 0 && !list.some((c) => c.id === selectedCategoryId.value)) {
    selectedCategoryId.value = list[0].id
  }
})

watch(txType, (next) => {
  if (next === 'income') {
    if (!categoriesStore.incomeCategories.some((c) => c.id === selectedCategoryId.value)) {
      selectedCategoryId.value = categoriesStore.incomeCategories[0]?.id ?? ''
    }
    addAdminFee.value = false
  } else {
    if (!categoriesStore.expenseCategories.some((c) => c.id === selectedCategoryId.value)) {
      selectedCategoryId.value = categoriesStore.expenseCategories[0]?.id ?? ''
    }
  }
})

function applyQuickAmount(val: number) {
  amountInput.value = String(val)
}

function close() {
  emit('update:open', false)
}

async function handleSubmit() {
  formError.value = ''
  if (parsedAmount.value <= 0) {
    formError.value = 'Masukkan nominal lebih besar dari 0.'
    return
  }
  if (!selectedCategoryId.value) {
    formError.value = 'Pilih kategori terlebih dahulu.'
    return
  }
  const uid = authStore.user?.uid
  if (!uid) return

  const dateMs = dateTimeInput.value ? new Date(dateTimeInput.value).getTime() : Date.now()
  saving.value = true
  try {
    if (props.transaction) {
      await transactionsStore.updateTransaction(uid, props.transaction.id, {
        type: txType.value,
        amount: parsedAmount.value,
        categoryId: selectedCategoryId.value,
        note: note.value.trim(),
        date: dateMs
      })
    } else {
      await transactionsStore.addTransaction(uid, {
        type: txType.value,
        amount: parsedAmount.value,
        categoryId: selectedCategoryId.value,
        note: note.value.trim(),
        date: dateMs,
        addAdminFee: addAdminFee.value && txType.value !== 'income',
        adminFeeAmount: Number(adminFeeInput.value) || meta.value.defaultAdminFee
      })
    }
    close()
  } catch {
    formError.value = 'Gagal menyimpan transaksi. Coba lagi.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AnimatePresence>
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
    >
      <motion.div
        :initial="{ opacity: 0 }"
        :animate="{ opacity: 1 }"
        :exit="{ opacity: 0 }"
        @click="close"
        class="fixed inset-0 bg-slate-950/45 backdrop-blur-sm"
      />

      <motion.div
        :initial="{ opacity: 0, y: 40, scale: 0.98 }"
        :animate="{ opacity: 1, y: 0, scale: 1 }"
        :exit="{ opacity: 0, y: 40, scale: 0.98 }"
        :transition="{ type: 'spring', damping: 28, stiffness: 320 }"
        class="relative w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto no-scrollbar rounded-t-[32px] sm:rounded-[32px] bg-white/95 dark:bg-gradient-to-b dark:from-[#091e3a]/95 dark:to-[#0f2d52]/95 backdrop-blur-2xl border border-sky-100 dark:border-white/15 shadow-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div class="w-12 h-1.5 rounded-full bg-slate-300 dark:bg-white/25 mx-auto mb-4 sm:hidden" />

        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">
            {{ isEditing ? 'Edit Transaksi' : 'Catat Cepat' }}
          </h2>
          <button
            type="button"
            @click="close"
            aria-label="Tutup"
            class="w-11 h-11 rounded-full bg-sky-50 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-200 hover:bg-sky-100 dark:hover:bg-white/20 cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-sky-50/90 dark:bg-white/10">
            <button
              v-for="item in [
                { key: 'expense', label: 'Pengeluaran' },
                { key: 'income', label: 'Pemasukan' },
                { key: 'transfer', label: 'Transfer' }
              ]"
              :key="item.key"
              type="button"
              @click="txType = item.key as TransactionType"
              class="min-h-11 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer"
              :class="
                txType === item.key
                  ? item.key === 'income'
                    ? 'bg-emerald-500 text-white shadow'
                    : item.key === 'transfer'
                      ? 'bg-sky-500 text-white shadow'
                      : 'bg-[#071a33] dark:bg-sky-500 text-white shadow'
                  : 'text-slate-600 dark:text-slate-200'
              "
            >
              {{ item.label }}
            </button>
          </div>

          <div
            class="rounded-3xl p-4 bg-gradient-to-br from-sky-50 via-white to-sky-100/70 dark:from-white/10 dark:to-sky-500/10 border border-sky-200/80 dark:border-white/15"
          >
            <p class="text-[11px] font-bold text-slate-500 dark:text-sky-200/80">
              Nominal ({{ meta.code }})
            </p>
            <input
              v-model="amountInput"
              type="text"
              inputmode="decimal"
              autofocus
              placeholder="0"
              class="w-full bg-transparent text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white focus:outline-none mt-1 tabular-nums"
            />
            <p class="text-xs font-semibold text-sky-700 dark:text-sky-300 mt-1 tabular-nums">
              {{ formattedLiveAmount }}
            </p>

            <div class="flex flex-wrap gap-1.5 mt-3">
              <button
                v-for="quick in meta.quickAmounts"
                :key="quick"
                type="button"
                @click="applyQuickAmount(quick)"
                class="min-h-10 px-3 rounded-full text-xs font-bold bg-white dark:bg-white/10 border border-sky-100 dark:border-white/15 text-slate-700 dark:text-white hover:bg-sky-500 hover:text-white transition whitespace-nowrap cursor-pointer tabular-nums"
              >
                + {{ formatCompactChip(quick) }}
              </button>
            </div>
          </div>

          <div>
            <p class="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
              Pilih Kategori
            </p>
            <div class="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
              <button
                v-for="cat in availableCategories"
                :key="cat.id"
                type="button"
                @click="selectedCategoryId = cat.id"
                class="min-h-[58px] p-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 text-center transition cursor-pointer"
                :class="
                  selectedCategoryId === cat.id
                    ? 'bg-sky-500/15 border-sky-500 ring-2 ring-sky-500/40'
                    : 'bg-white/80 dark:bg-white/5 border-sky-100 dark:border-white/10 hover:bg-sky-50 dark:hover:bg-white/10'
                "
              >
                <span
                  class="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-sm shrink-0"
                  :style="{ backgroundColor: cat.color }"
                >
                  <CategoryIcon :name="cat.icon" size-class="w-4 h-4" />
                </span>
                <span class="text-[11px] font-semibold text-slate-800 dark:text-slate-100 leading-tight line-clamp-1">
                  {{ cat.name }}
                </span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Tanggal & Waktu
              </label>
              <div class="relative">
                <Calendar class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  v-model="dateTimeInput"
                  type="datetime-local"
                  class="w-full min-h-11 pl-10 pr-3 rounded-2xl bg-sky-50/70 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                Catatan (Opsional)
              </label>
              <input
                v-model="note"
                type="text"
                placeholder="Kopi, makan siang, dll..."
                class="w-full min-h-11 px-3.5 rounded-2xl bg-sky-50/70 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-xs font-semibold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div
            v-if="!isEditing && txType !== 'income'"
            class="rounded-2xl p-3.5 bg-sky-50/70 dark:bg-white/5 border border-sky-100 dark:border-white/15 space-y-2.5"
          >
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-xs font-bold text-slate-800 dark:text-white">Tambah biaya admin transfer</p>
                <p class="text-[11px] text-slate-500 dark:text-sky-200/70">
                  Otomatis membuat pengeluaran Biaya Admin Transfer terhubung
                </p>
              </div>
              <button
                type="button"
                @click="addAdminFee = !addAdminFee"
                aria-label="Aktifkan biaya admin transfer"
                class="w-12 h-7 rounded-full transition p-1 cursor-pointer shrink-0"
                :class="addAdminFee ? 'bg-sky-500' : 'bg-slate-300 dark:bg-white/25'"
              >
                <div
                  class="w-5 h-5 rounded-full bg-white shadow transition-transform"
                  :class="addAdminFee ? 'translate-x-5' : 'translate-x-0'"
                />
              </button>
            </div>

            <div v-if="addAdminFee" class="flex items-center gap-2">
              <span class="text-xs font-bold text-slate-500 dark:text-slate-200">{{ meta.symbol }}</span>
              <input
                v-model="adminFeeInput"
                type="number"
                min="0"
                class="flex-1 min-h-10 px-3 rounded-xl bg-white dark:bg-white/10 border border-sky-200 dark:border-white/15 text-xs font-bold text-slate-900 dark:text-white focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div
            v-if="formError"
            class="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 px-3.5 py-2.5 rounded-2xl"
          >
            <ShieldAlert class="w-4 h-4 shrink-0" />
            <span>{{ formError }}</span>
          </div>

          <button
            type="submit"
            :disabled="saving"
            class="w-full min-h-12 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm shadow-lg shadow-sky-500/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check class="w-4 h-4" />
            <span>{{ saving ? 'Menyimpan...' : isEditing ? 'Simpan Perubahan' : 'Simpan Transaksi' }}</span>
          </button>
        </form>
      </motion.div>
    </div>
  </AnimatePresence>
</template>
