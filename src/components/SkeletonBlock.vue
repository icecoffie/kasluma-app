<script setup lang="ts">
withDefaults(
  defineProps<{
    height?: string
    rounded?: string
  }>(),
  {
    height: 'h-24',
    rounded: 'rounded-[24px]'
  }
)
</script>

<template>
  <div
    class="w-full animate-pulse bg-white/50 dark:bg-white/10 border border-white/40 dark:border-white/5"
    :class="[height, rounded]"
  />
</template>
