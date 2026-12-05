<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { Home, BarChart3, Sparkles, ArrowLeftRight, Settings, Plus } from 'lucide-vue-next'
import AiOrb from './AiOrb.vue'
import UserAvatar from './UserAvatar.vue'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits<{
  openAdd: []
}>()

const route = useRoute()
const authStore = useAuthStore()

const navItems = [
  { name: 'dashboard', to: '/', label: 'Beranda', icon: Home },
  { name: 'stats', to: '/stats', label: 'Statistik', icon: BarChart3 },
  { name: 'ai', to: '/ai', label: 'AI', icon: Sparkles },
  { name: 'transactions', to: '/transactions', label: 'Transaksi', icon: ArrowLeftRight },
  { name: 'settings', to: '/settings', label: 'Lainnya', icon: Settings }
]

const currentName = computed(() => route.name as string)
</script>

<template>
  <div class="min-h-dvh flex flex-col lg:flex-row max-w-[1280px] mx-auto">
    <aside
      class="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh p-5 justify-between"
    >
      <div class="space-y-6">
        <div class="flex items-center gap-3 px-2 pt-2">
          <AiOrb size="sm" />
          <p class="font-extrabold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            KasLuma
          </p>
        </div>

        <button
          type="button"
          @click="emit('openAdd')"
          class="w-full min-h-12 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-semibold text-sm shadow-lg shadow-sky-500/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Plus class="w-5 h-5" />
          <span>Catat Transaksi</span>
        </button>

        <nav class="space-y-1.5">
          <RouterLink
            v-for="item in navItems"
            :key="item.name"
            :to="item.to"
            class="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all whitespace-nowrap"
            :class="
              currentName === item.name
                ? 'bg-[#071a33] dark:bg-gradient-to-r dark:from-sky-500 dark:to-blue-600 text-white shadow-md shadow-sky-950/15'
                : 'text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10'
            "
          >
            <component
              :is="item.icon"
              class="w-5 h-5 shrink-0"
              :class="currentName === item.name ? 'text-sky-300 dark:text-white' : ''"
            />
            <span>{{ item.label }}</span>
          </RouterLink>
        </nav>
      </div>

      <RouterLink
        to="/settings"
        class="rounded-3xl p-3.5 bg-white/80 dark:bg-[#0a2342]/80 backdrop-blur-xl border border-sky-100 dark:border-white/15 flex items-center gap-3 hover:bg-white dark:hover:bg-[#0f2f57] transition"
      >
        <UserAvatar
          :avatar="authStore.profile?.avatar"
          :name="authStore.profile?.name"
          size-class="w-10 h-10"
          text-class="text-lg"
        />
        <div class="min-w-0">
          <p class="text-xs font-bold text-slate-900 dark:text-white truncate">
            {{ authStore.profile?.name ?? 'Pengguna' }}
          </p>
          <p class="text-[11px] text-slate-500 dark:text-sky-200/70 truncate">
            {{ authStore.profile?.currency ?? 'IDR' }}
          </p>
        </div>
      </RouterLink>
    </aside>

    <main class="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 lg:pb-10">
      <slot />
    </main>

    <div
      class="lg:hidden fixed bottom-0 inset-x-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 pointer-events-none"
    >
      <div class="max-w-md mx-auto flex items-center justify-center gap-3 pointer-events-auto">
        <nav
          class="flex-1 flex items-center justify-between px-2 py-1.5 rounded-full bg-[#071a33]/95 dark:bg-[#041122]/95 backdrop-blur-xl border border-white/15 shadow-[0_18px_40px_-10px_rgba(7,26,51,0.55)]"
        >
          <RouterLink
            v-for="item in navItems"
            :key="item.name"
            :to="item.to"
            :aria-label="item.label"
            class="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-all duration-200 whitespace-nowrap"
            :class="
              currentName === item.name
                ? 'bg-gradient-to-tr from-sky-500 to-blue-600 text-white shadow-[0_4px_18px_rgba(14,165,233,0.55)] px-3.5 gap-1.5'
                : 'text-slate-300 hover:text-white'
            "
          >
            <component :is="item.icon" class="w-5 h-5 shrink-0" />
            <span v-if="currentName === item.name" class="text-xs font-semibold hidden sm:inline">
              {{ item.label }}
            </span>
          </RouterLink>
        </nav>

        <button
          type="button"
          @click="emit('openAdd')"
          aria-label="Tambah transaksi"
          class="w-13 h-13 shrink-0 rounded-full bg-white/95 dark:bg-[#0b2747]/95 backdrop-blur-xl border-2 border-sky-500 text-sky-600 dark:text-sky-300 shadow-[0_12px_28px_-6px_rgba(14,165,233,0.45)] flex items-center justify-center active:scale-90 transition cursor-pointer"
        >
          <Plus class="w-6 h-6 stroke-[2.5]" />
        </button>
      </div>
    </div>
  </div>
</template>
