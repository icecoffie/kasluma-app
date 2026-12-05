<script setup lang="ts">
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions
} from 'chart.js'
import { useCurrency } from '@/composables/useCurrency'

ChartJS.register(ArcElement, Tooltip, Legend)

const props = defineProps<{
  labels: string[]
  values: number[]
  colors: string[]
}>()

const { format } = useCurrency()

const chartData = computed<ChartData<'doughnut'>>(() => ({
  labels: props.labels,
  datasets: [
    {
      data: props.values,
      backgroundColor: props.colors,
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.7)',
      hoverOffset: 6
    }
  ]
}))

const chartOptions = computed<ChartOptions<'doughnut'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      callbacks: {
        label: (ctx) => `${ctx.label}: ${format(Number(ctx.raw || 0))}`
      }
    }
  }
}))
</script>

<template>
  <div class="relative h-52 w-full">
    <Doughnut :data="chartData" :options="chartOptions" />
  </div>
</template>
