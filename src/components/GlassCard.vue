<script setup lang="ts">
withDefaults(
  defineProps<{
    padding?: string
    hoverable?: boolean
  }>(),
  {
    padding: 'p-5',
    hoverable: false
  }
)
</script>

<template>
  <div
    class="rounded-[28px] bg-white/80 dark:bg-gradient-to-br dark:from-[#0a2342]/85 dark:to-[#12355b]/75 backdrop-blur-xl border border-sky-100/90 dark:border-white/15 shadow-[0_12px_34px_-12px_rgba(14,165,233,0.16)] dark:shadow-[0_16px_42px_-14px_rgba(2,10,24,0.75)] transition-all duration-200"
    :class="[
      padding,
      hoverable ? 'hover:bg-white/95 dark:hover:from-[#0d2b50]/90 dark:hover:to-[#16406e]/85 hover:-translate-y-0.5' : ''
    ]"
  >
    <slot />
  </div>
</template>
