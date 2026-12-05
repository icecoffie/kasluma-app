<script setup lang="ts">
import { computed, type Component } from 'vue'
import {
  ShoppingCart,
  Utensils,
  Coffee,
  ShoppingBag,
  Car,
  Receipt,
  ArrowLeftRight,
  Repeat,
  HeartPulse,
  GraduationCap,
  Gamepad2,
  HeartHandshake,
  Wallet,
  Sparkles,
  Laptop,
  Gift,
  Home,
  Smartphone,
  Plane,
  Music,
  Dumbbell,
  PiggyBank,
  MoreHorizontal
} from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    name?: string
    sizeClass?: string
  }>(),
  {
    name: 'MoreHorizontal',
    sizeClass: 'w-5 h-5'
  }
)

const iconMap: Record<string, Component> = {
  ShoppingCart,
  Utensils,
  Coffee,
  ShoppingBag,
  Car,
  Receipt,
  ArrowLeftRight,
  Repeat,
  HeartPulse,
  GraduationCap,
  Gamepad2,
  HeartHandshake,
  Wallet,
  Sparkles,
  Laptop,
  Gift,
  Home,
  Smartphone,
  Plane,
  Music,
  Dumbbell,
  PiggyBank,
  MoreHorizontal
}

const resolvedIcon = computed(() => iconMap[props.name] ?? MoreHorizontal)
</script>

<template>
  <component :is="resolvedIcon" :class="sizeClass" />
</template>
