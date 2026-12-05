<script setup lang="ts">
import { ref, watch } from 'vue'
import { useCurrency } from '@/composables/useCurrency'

const props = defineProps<{
  value: number
}>()

const { format } = useCurrency()
const displayValue = ref(props.value)
let rafId: number | null = null

watch(
  () => props.value,
  (nextVal, prevVal) => {
    if (rafId !== null) cancelAnimationFrame(rafId)
    const startVal = typeof prevVal === 'number' ? prevVal : 0
    const duration = 550
    const startTime = performance.now()

    const step = (now: number) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      displayValue.value = startVal + (nextVal - startVal) * eased
      if (progress < 1) {
        rafId = requestAnimationFrame(step)
      } else {
        displayValue.value = nextVal
        rafId = null
      }
    }
    rafId = requestAnimationFrame(step)
  },
  { immediate: true }
)
</script>

<template>
  <span class="tabular-nums">{{ format(displayValue) }}</span>
</template>
