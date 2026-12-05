<script setup lang="ts">
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  type ChartData,
  type ChartOptions
} from 'chart.js'
import { useCurrency } from '@/composables/useCurrency'
import { useTheme } from '@/composables/useTheme'

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

const props = withDefaults(
  defineProps<{
    labels: string[]
    values: number[]
    secondaryValues?: number[]
    primaryLabel?: string
    secondaryLabel?: string
  }>(),
  {
    primaryLabel: 'Pengeluaran',
    secondaryLabel: 'Pemasukan'
  }
)

const { format } = useCurrency()
const { isDark } = useTheme()

const chartData = computed<ChartData<'bar'>>(() => {
  const datasets: ChartData<'bar'>['datasets'] = [
    {
      label: props.primaryLabel,
      data: props.values,
      backgroundColor: '#0ea5e9',
      borderRadius: 10,
      maxBarThickness: 26
    }
  ]
  if (props.secondaryValues) {
    datasets.unshift({
      label: props.secondaryLabel,
      data: props.secondaryValues,
      backgroundColor: '#10b981',
      borderRadius: 10,
      maxBarThickness: 26
    })
  }
  return {
    labels: props.labels,
    datasets
  }
})

const chartOptions = computed<ChartOptions<'bar'>>(() => {
  const tickColor = isDark.value ? '#cbd5e1' : '#475569'
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: !!props.secondaryValues,
        labels: {
          color: tickColor,
          usePointStyle: true,
          boxWidth: 8,
          font: { family: 'Montserrat', size: 11 }
        }
      },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${format(Number(ctx.raw || 0))}`
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: tickColor, font: { family: 'Montserrat', size: 11 } }
      },
      y: {
        grid: { color: isDark.value ? 'rgba(255,255,255,0.08)' : 'rgba(148,163,184,0.18)' },
        ticks: { display: false }
      }
    }
  }
})
</script>

<template>
  <div class="relative h-52 w-full">
    <Bar :data="chartData" :options="chartOptions" />
  </div>
</template>
