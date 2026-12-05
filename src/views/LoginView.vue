<script setup lang="ts">
import { ref } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { motion } from 'motion-v'
import { Mail, Lock, ArrowRight, Eye, EyeOff } from 'lucide-vue-next'
import AiOrb from '@/components/AiOrb.vue'
import GlassCard from '@/components/GlassCard.vue'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const emailError = ref('')
const passwordError = ref('')
const serverError = ref('')

function validate(): boolean {
  emailError.value = ''
  passwordError.value = ''
  serverError.value = ''

  if (!email.value.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
    emailError.value = 'Masukkan alamat email yang valid.'
  }
  if (password.value.length < 6) {
    passwordError.value = 'Kata sandi minimal 6 karakter.'
  }
  return !emailError.value && !passwordError.value
}

async function handleSubmit() {
  if (!validate()) return
  try {
    await authStore.login(email.value.trim(), password.value)
    router.push(authStore.needsOnboarding ? '/onboarding' : '/')
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? ''
    if (code.includes('operation-not-allowed')) {
      serverError.value = 'Metode login Email/Password belum diaktifkan di Firebase Console.'
    } else if (
      code.includes('invalid-credential') ||
      code.includes('wrong-password') ||
      code.includes('user-not-found')
    ) {
      serverError.value = 'Email atau kata sandi tidak sesuai.'
    } else {
      serverError.value = 'Gagal masuk. Periksa koneksi internet Anda.'
    }
  }
}
</script>

<template>
  <div class="min-h-dvh flex items-center justify-center p-4 sm:p-6">
    <motion.div
      :initial="{ opacity: 0, y: 18 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.4 }"
      class="w-full max-w-md"
    >
      <div class="flex flex-col items-center text-center mb-6">
        <AiOrb size="lg" class="mb-4" />
        <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
          Selamat Datang Kembali
        </h1>
        <p class="text-sm text-slate-600 dark:text-sky-100/80 mt-1.5">
          Kelola arus kas pribadi lebih tenang bersama KasLuma
        </p>
      </div>

      <GlassCard padding="p-6 sm:p-8">
        <form @submit.prevent="handleSubmit" class="space-y-4" novalidate>
          <div
            v-if="serverError"
            class="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-semibold"
          >
            {{ serverError }}
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Alamat Email
            </label>
            <div class="relative">
              <Mail class="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                v-model="email"
                type="email"
                placeholder="nama@email.com"
                class="w-full min-h-12 pl-11 pr-4 rounded-2xl bg-white/90 dark:bg-white/10 border text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                :class="emailError ? 'border-rose-400' : 'border-sky-100 dark:border-white/15'"
              />
            </div>
            <p v-if="emailError" class="text-xs font-medium text-rose-600 dark:text-rose-400 mt-1">
              {{ emailError }}
            </p>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
              Kata Sandi
            </label>
            <div class="relative">
              <Lock class="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                v-model="password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="Minimal 6 karakter"
                class="w-full min-h-12 pl-11 pr-11 rounded-2xl bg-white/90 dark:bg-white/10 border text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 transition"
                :class="passwordError ? 'border-rose-400' : 'border-sky-100 dark:border-white/15'"
              />
              <button
                type="button"
                @click="showPassword = !showPassword"
                aria-label="Tampilkan kata sandi"
                class="absolute right-2 top-1/2 -translate-y-1/2 min-w-10 min-h-10 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <EyeOff v-if="showPassword" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
            <p v-if="passwordError" class="text-xs font-medium text-rose-600 dark:text-rose-400 mt-1">
              {{ passwordError }}
            </p>
          </div>

          <button
            type="submit"
            :disabled="authStore.loading"
            class="w-full min-h-12 rounded-2xl bg-gradient-to-r from-sky-500 to-blue-600 text-white font-bold text-sm shadow-lg shadow-sky-500/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <span>{{ authStore.loading ? 'Memproses...' : 'Masuk Sekarang' }}</span>
            <ArrowRight v-if="!authStore.loading" class="w-4 h-4" />
          </button>
        </form>

        <p class="text-center text-xs font-medium text-slate-600 dark:text-sky-100/75 mt-6">
          Belum punya akun?
          <RouterLink to="/register" class="text-sky-600 dark:text-sky-300 font-bold hover:underline">
            Daftar gratis
          </RouterLink>
        </p>
      </GlassCard>
    </motion.div>
  </div>
</template>
