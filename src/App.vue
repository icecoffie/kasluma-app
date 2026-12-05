<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute, RouterView } from 'vue-router'
import { MotionConfig } from 'motion-v'
import PastelBackground from '@/components/PastelBackground.vue'
import AppShell from '@/components/AppShell.vue'
import TransactionModal from '@/components/TransactionModal.vue'
import { useTheme } from '@/composables/useTheme'
import type { Transaction } from '@/types'

useTheme()

const route = useRoute()
const showAddModal = ref(false)
const editingTransaction = ref<Transaction | null>(null)

const isAuthScreen = computed(() =>
  ['login', 'register', 'onboarding'].includes(String(route.name))
)

function openCreateModal() {
  editingTransaction.value = null
  showAddModal.value = true
}

function openEditModal(tx: Transaction) {
  editingTransaction.value = tx
  showAddModal.value = true
}
</script>

<template>
  <MotionConfig reducedMotion="user">
    <PastelBackground />

    <template v-if="isAuthScreen">
      <RouterView v-slot="{ Component }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </template>

    <AppShell v-else @open-add="openCreateModal">
      <RouterView v-slot="{ Component }">
        <Transition name="page-fade" mode="out-in">
          <component :is="Component" @edit-transaction="openEditModal" @open-add="openCreateModal" />
        </Transition>
      </RouterView>
    </AppShell>

    <TransactionModal
      v-model:open="showAddModal"
      :transaction="editingTransaction"
    />
  </MotionConfig>
</template>

<style scoped>
.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.page-fade-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
