<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { Download, LogOut, Moon, Sun, Plus, Trash2, Pencil, Check, X, Upload } from 'lucide-vue-next'
import GlassCard from '@/components/GlassCard.vue'
import CategoryIcon from '@/components/CategoryIcon.vue'
import UserAvatar from '@/components/UserAvatar.vue'
import { useAuthStore } from '@/stores/auth'
import { useCategoriesStore } from '@/stores/categories'
import { useTransactionsStore } from '@/stores/transactions'
import { useCurrency } from '@/composables/useCurrency'
import { useTheme } from '@/composables/useTheme'
import { CURRENCIES } from '@/lib/currencies'
import { ICON_OPTIONS, COLOR_OPTIONS } from '@/lib/defaultCategories'
import type { Category, CategoryType, CurrencyCode } from '@/types'

const router = useRouter()
const authStore = useAuthStore()
const categoriesStore = useCategoriesStore()
const transactionsStore = useTransactionsStore()
const { format } = useCurrency()
const { isDark, toggleDark } = useTheme()

const avatarOptions = ['🌊', '🐋', '🫧', '⛅', '🧭', '💎', '🏝️', '🐬']
const profileName = ref(authStore.profile?.name ?? '')
const profileAvatar = ref(authStore.profile?.avatar ?? '🌊')
const selectedCurrency = ref<CurrencyCode>(authStore.profile?.currency ?? 'IDR')
const monthlyBudget = ref(String(authStore.profile?.monthlyBudget ?? 0))
const startingBalance = ref(String(authStore.profile?.startingBalance ?? 0))
const savedMessage = ref('')
const profileError = ref('')
const photoInputRef = ref<HTMLInputElement | null>(null)
const uploadingPhoto = ref(false)

watch(
  () => authStore.profile,
  (p) => {
    if (!p) return
    profileName.value = p.name
    profileAvatar.value = p.avatar
    selectedCurrency.value = p.currency
    monthlyBudget.value = String(p.monthlyBudget)
    startingBalance.value = String(p.startingBalance)
  }
)

const hasCustomPhoto = computed(() => profileAvatar.value.startsWith('data:image/'))

const showCategoryForm = ref(false)
const editingCat = ref<Category | null>(null)
const catName = ref('')
const catType = ref<CategoryType>('expense')
const catIcon = ref(ICON_OPTIONS[0])
const catColor = ref(COLOR_OPTIONS[0])
const catError = ref('')

const allCategories = computed(() => categoriesStore.categories)

function triggerPhotoSelect() {
  photoInputRef.value?.click()
}

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'))
      img.onload = () => {
        const size = 180
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'))
          return
        }
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
        if (dataUrl.length > 78000) {
          resolve(canvas.toDataURL('image/jpeg', 0.55))
        } else {
          resolve(dataUrl)
        }
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

async function handlePhotoUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  profileError.value = ''
  if (!file.type.startsWith('image/')) {
    profileError.value = 'Pilih file gambar yang valid (JPG, PNG, atau WebP).'
    return
  }

  uploadingPhoto.value = true
  try {
    const compressed = await compressImageFile(file)
    profileAvatar.value = compressed
    await authStore.updateProfileData({ avatar: compressed })
    savedMessage.value = 'Foto profil berhasil diunggah.'
    setTimeout(() => (savedMessage.value = ''), 2500)
  } catch (err: unknown) {
    profileError.value = err instanceof Error ? err.message : 'Gagal memproses foto profil.'
  } finally {
    uploadingPhoto.value = false
  }
}

async function resetAvatarToEmoji() {
  profileAvatar.value = '🌊'
  await authStore.updateProfileData({ avatar: '🌊' })
  savedMessage.value = 'Foto profil dikembalikan ke ikon bawaan.'
  setTimeout(() => (savedMessage.value = ''), 2500)
}

async function saveProfile() {
  profileError.value = ''
  if (!profileName.value.trim()) {
    profileError.value = 'Nama tampilan tidak boleh kosong.'
    return
  }
  await authStore.updateProfileData({
    name: profileName.value.trim(),
    avatar: profileAvatar.value,
    currency: selectedCurrency.value,
    monthlyBudget: Math.max(0, Number(monthlyBudget.value) || 0),
    startingBalance: Math.max(0, Number(startingBalance.value) || 0)
  })
  savedMessage.value = 'Pengaturan berhasil disimpan.'
  setTimeout(() => (savedMessage.value = ''), 2500)
}

function openNewCategory() {
  editingCat.value = null
  catName.value = ''
  catType.value = 'expense'
  catIcon.value = ICON_OPTIONS[0]
  catColor.value = COLOR_OPTIONS[0]
  catError.value = ''
  showCategoryForm.value = true
}

function openEditCategory(cat: Category) {
  editingCat.value = cat
  catName.value = cat.name
  catType.value = cat.type
  catIcon.value = cat.icon
  catColor.value = cat.color
  catError.value = ''
  showCategoryForm.value = true
}

async function saveCategory() {
  const uid = authStore.user?.uid
  if (!uid) return
  if (!catName.value.trim()) {
    catError.value = 'Nama kategori wajib diisi.'
    return
  }

  if (editingCat.value) {
    await categoriesStore.updateCategory(uid, editingCat.value.id, {
      name: catName.value.trim(),
      icon: catIcon.value,
      color: catColor.value
    })
  } else {
    await categoriesStore.addCategory(uid, {
      name: catName.value.trim(),
      type: catType.value,
      icon: catIcon.value,
      color: catColor.value
    })
  }
  showCategoryForm.value = false
}

async function removeCategory(id: string) {
  const uid = authStore.user?.uid
  if (!uid) return
  await categoriesStore.deleteCategory(uid, id)
}

function exportCsv() {
  const headers = ['Tanggal', 'Tipe', 'Kategori', 'Nominal', 'Catatan']
  const rows = transactionsStore.transactions.map((tx) => {
    const dateStr = new Date(tx.date).toISOString()
    const catName = categoriesStore.getById(tx.categoryId)?.name ?? 'Lainnya'
    const safeNote = `"${tx.note.replace(/"/g, '""')}"`
    return [dateStr, tx.type, catName, tx.amount, safeNote].join(',')
  })
  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `kasluma-transaksi-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

async function handleLogout() {
  await authStore.logout()
  router.push('/login')
}
</script>

<template>
  <div class="space-y-5 max-w-4xl">
    <div>
      <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white">Pengaturan</h1>
      <p class="text-xs text-slate-600 dark:text-sky-200/75">
        Sesuaikan foto profil, mata uang, anggaran, dan kategori
      </p>
    </div>

    <div
      v-if="savedMessage"
      class="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold"
    >
      {{ savedMessage }}
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <GlassCard padding="p-5" class="space-y-4">
        <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">Profil & Mata Uang</h2>

        <div
          v-if="profileError"
          class="px-3.5 py-2.5 rounded-2xl bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs font-bold"
        >
          {{ profileError }}
        </div>

        <div class="flex items-center gap-4">
          <UserAvatar
            :avatar="profileAvatar"
            :name="profileName"
            size-class="w-16 h-16"
            text-class="text-2xl"
          />
          <div class="flex flex-wrap items-center gap-2">
            <input
              ref="photoInputRef"
              type="file"
              accept="image/*"
              class="hidden"
              @change="handlePhotoUpload"
            />
            <button
              type="button"
              :disabled="uploadingPhoto"
              @click="triggerPhotoSelect"
              class="min-h-11 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Upload class="w-4 h-4" />
              <span>{{ uploadingPhoto ? 'Mengunggah...' : 'Unggah Foto' }}</span>
            </button>
            <button
              v-if="hasCustomPhoto"
              type="button"
              @click="resetAvatarToEmoji"
              class="min-h-11 px-3.5 rounded-2xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
            >
              Hapus Foto
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-600 dark:text-sky-200/80 mb-2">Atau Pilih Ikon</label>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="av in avatarOptions"
              :key="av"
              type="button"
              @click="profileAvatar = av"
              class="w-11 h-11 rounded-2xl text-xl flex items-center justify-center border transition cursor-pointer"
              :class="
                profileAvatar === av
                  ? 'bg-sky-600 text-white border-sky-500 shadow'
                  : 'bg-white/85 dark:bg-white/5 border-sky-100 dark:border-white/15'
              "
            >
              {{ av }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-600 dark:text-sky-200/80 mb-1">Nama Tampilan</label>
          <input
            v-model="profileName"
            type="text"
            class="w-full min-h-11 px-4 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold text-slate-600 dark:text-sky-200/80 mb-1">Mata Uang</label>
            <select
              v-model="selectedCurrency"
              class="w-full min-h-11 px-3.5 rounded-2xl bg-white/90 dark:bg-[#0d2747] border border-sky-100 dark:border-white/15 text-xs font-bold text-slate-900 dark:text-white focus:outline-none"
            >
              <option v-for="c in CURRENCIES" :key="c.code" :value="c.code">
                {{ c.flag }} {{ c.code }} ({{ c.symbol }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-600 dark:text-sky-200/80 mb-1">Anggaran Bulanan</label>
            <input
              v-model="monthlyBudget"
              type="number"
              min="0"
              class="w-full min-h-11 px-3.5 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none tabular-nums"
            />
            <p class="text-[11px] text-slate-500 dark:text-sky-200/70 mt-1 tabular-nums">
              {{ format(Number(monthlyBudget) || 0, selectedCurrency) }}
            </p>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-600 dark:text-sky-200/80 mb-1">Saldo Awal</label>
          <input
            v-model="startingBalance"
            type="number"
            min="0"
            class="w-full min-h-11 px-3.5 rounded-2xl bg-white/90 dark:bg-white/10 border border-sky-100 dark:border-white/15 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none tabular-nums"
          />
          <p class="text-[11px] text-slate-500 dark:text-sky-200/70 mt-1 tabular-nums">
            {{ format(Number(startingBalance) || 0, selectedCurrency) }}
          </p>
        </div>

        <button
          type="button"
          @click="saveProfile"
          class="w-full min-h-11 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white text-xs font-bold shadow cursor-pointer"
        >
          Simpan Profil & Anggaran
        </button>
      </GlassCard>

      <GlassCard padding="p-5" class="space-y-4">
        <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">Tampilan & Data</h2>

        <div class="flex items-center justify-between p-3.5 rounded-2xl bg-sky-50/75 dark:bg-white/5 border border-sky-100 dark:border-white/15">
          <div class="flex items-center gap-3">
            <Moon v-if="isDark" class="w-5 h-5 text-sky-300" />
            <Sun v-else class="w-5 h-5 text-amber-500" />
            <div>
              <p class="text-xs font-bold text-slate-900 dark:text-white">Mode Gelap</p>
              <p class="text-[11px] text-slate-500 dark:text-sky-200/70">Biru laut tua dengan gradasi lembut</p>
            </div>
          </div>
          <button
            type="button"
            @click="toggleDark()"
            aria-label="Aktifkan mode gelap"
            class="w-12 h-7 rounded-full p-1 transition cursor-pointer"
            :class="isDark ? 'bg-sky-500' : 'bg-slate-300'"
          >
            <div
              class="w-5 h-5 rounded-full bg-white shadow transition-transform"
              :class="isDark ? 'translate-x-5' : 'translate-x-0'"
            />
          </button>
        </div>

        <button
          type="button"
          @click="exportCsv"
          class="w-full min-h-12 px-4 rounded-2xl bg-sky-50/75 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-sky-100 dark:border-white/15 flex items-center justify-between text-xs font-bold text-slate-800 dark:text-white transition cursor-pointer"
        >
          <span class="flex items-center gap-2.5">
            <Download class="w-4 h-4 text-sky-600 dark:text-sky-300" />
            Ekspor Transaksi ke CSV
          </span>
          <span class="text-[11px] text-slate-500 dark:text-sky-200/70 tabular-nums">
            {{ transactionsStore.transactions.length }} baris
          </span>
        </button>

        <button
          type="button"
          @click="handleLogout"
          class="w-full min-h-12 px-4 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 flex items-center justify-center gap-2 text-xs font-extrabold text-rose-700 dark:text-rose-300 transition cursor-pointer"
        >
          <LogOut class="w-4 h-4" />
          <span>Keluar dari Akun</span>
        </button>
      </GlassCard>
    </div>

    <GlassCard padding="p-5" class="space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">Kelola Kategori</h2>
          <p class="text-[11px] text-slate-500 dark:text-sky-200/75">Tambah, ubah, atau hapus kategori kustom Anda</p>
        </div>
        <button
          type="button"
          @click="openNewCategory"
          class="min-h-11 px-4 rounded-full bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
        >
          <Plus class="w-4 h-4" />
          <span>Tambah</span>
        </button>
      </div>

      <div
        v-if="showCategoryForm"
        class="p-4 rounded-3xl bg-white/90 dark:bg-white/5 border border-sky-300 dark:border-white/20 space-y-3"
      >
        <div class="flex items-center justify-between">
          <p class="text-xs font-extrabold text-slate-900 dark:text-white">
            {{ editingCat ? 'Ubah Kategori' : 'Kategori Baru' }}
          </p>
          <button
            type="button"
            @click="showCategoryForm = false"
            aria-label="Batal"
            class="min-w-10 min-h-10 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <p v-if="catError" class="text-xs font-bold text-rose-600 dark:text-rose-400">
          {{ catError }}
        </p>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            v-model="catName"
            type="text"
            placeholder="Nama kategori"
            class="min-h-11 px-3.5 rounded-2xl bg-white dark:bg-white/10 border border-sky-100 dark:border-white/15 text-xs font-bold text-slate-900 dark:text-white"
          />

          <select
            v-if="!editingCat"
            v-model="catType"
            class="min-h-11 px-3.5 rounded-2xl bg-white dark:bg-[#0d2747] border border-sky-100 dark:border-white/15 text-xs font-bold text-slate-900 dark:text-white"
          >
            <option value="expense">Pengeluaran</option>
            <option value="income">Pemasukan</option>
          </select>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="ic in ICON_OPTIONS"
            :key="ic"
            type="button"
            @click="catIcon = ic"
            class="w-11 h-11 rounded-xl flex items-center justify-center border cursor-pointer"
            :class="
              catIcon === ic
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-white/80 dark:bg-white/5 border-sky-100 dark:border-white/15 text-slate-700 dark:text-slate-200'
            "
          >
            <CategoryIcon :name="ic" size-class="w-4 h-4" />
          </button>
        </div>

        <div class="flex flex-wrap gap-2">
          <button
            v-for="col in COLOR_OPTIONS"
            :key="col"
            type="button"
            @click="catColor = col"
            class="w-9 h-9 rounded-full border-2 cursor-pointer transition"
            :class="catColor === col ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'"
            :style="{ backgroundColor: col }"
          />
        </div>

        <button
          type="button"
          @click="saveCategory"
          class="min-h-11 px-5 rounded-full bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Check class="w-4 h-4" />
          <span>Simpan Kategori</span>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        <div
          v-for="cat in allCategories"
          :key="cat.id"
          class="p-3 rounded-2xl bg-sky-50/70 dark:bg-white/5 border border-sky-100 dark:border-white/15 flex items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span
              class="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
              :style="{ backgroundColor: cat.color }"
            >
              <CategoryIcon :name="cat.icon" size-class="w-4 h-4" />
            </span>
            <div class="min-w-0">
              <p class="text-xs font-bold text-slate-900 dark:text-white truncate">{{ cat.name }}</p>
              <p class="text-[10px] font-semibold text-slate-500 dark:text-sky-200/70">
                {{ cat.type === 'income' ? 'Pemasukan' : 'Pengeluaran' }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <button
              type="button"
              @click="openEditCategory(cat)"
              aria-label="Edit kategori"
              class="min-w-10 min-h-10 rounded-xl flex items-center justify-center hover:bg-sky-500/15 text-slate-500 hover:text-sky-600 cursor-pointer"
            >
              <Pencil class="w-3.5 h-3.5" />
            </button>
            <button
              v-if="!cat.isDefault"
              type="button"
              @click="removeCategory(cat.id)"
              aria-label="Hapus kategori"
              class="min-w-10 min-h-10 rounded-xl flex items-center justify-center hover:bg-rose-500/15 text-slate-500 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </GlassCard>
  </div>
</template>
