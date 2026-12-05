<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    avatar?: string
    name?: string
    sizeClass?: string
    textClass?: string
  }>(),
  {
    avatar: '🌊',
    name: 'Pengguna',
    sizeClass: 'w-11 h-11',
    textClass: 'text-xl'
  }
)

const isImage = computed(
  () => typeof props.avatar === 'string' && (props.avatar.startsWith('data:image/') || props.avatar.startsWith('http'))
)
</script>

<template>
  <div
    class="rounded-full overflow-hidden flex items-center justify-center shrink-0 bg-gradient-to-br from-sky-100 to-white dark:from-[#0f2d52] dark:to-[#1e4976] border border-sky-200/80 dark:border-white/20 shadow-sm"
    :class="sizeClass"
  >
    <img
      v-if="isImage"
      :src="avatar"
      :alt="name"
      referrerpolicy="no-referrer"
      class="w-full h-full object-cover"
    />
    <span v-else :class="textClass">{{ avatar || '🌊' }}</span>
  </div>
</template>
