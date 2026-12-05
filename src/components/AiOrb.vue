<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { size: 'md' }
)

const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-11 h-11',
  md: 'w-16 h-16',
  lg: 'w-24 h-24'
}
</script>

<template>
  <div class="relative inline-flex items-center justify-center shrink-0" :class="sizeClasses[size]">
    <div
      class="absolute inset-0 rounded-full blur-xl animate-orb-pulse"
      style="background: radial-gradient(circle, rgba(56,189,248,0.65) 0%, rgba(14,165,233,0.3) 55%, rgba(10,35,66,0) 78%)"
    />
    <div
      class="relative w-full h-full animate-orb-float overflow-hidden shadow-[0_14px_30px_-8px_rgba(3,105,161,0.45),inset_0_-10px_20px_rgba(7,26,51,0.6),inset_0_4px_14px_rgba(255,255,255,0.95)] dark:shadow-[0_14px_32px_-8px_rgba(56,189,248,0.35),inset_0_-10px_20px_rgba(4,13,26,0.75),inset_0_4px_14px_rgba(255,255,255,0.85)]"
      style="
        border-radius: 52% 48% 49% 51% / 48% 52% 48% 52%;
        background:
          radial-gradient(circle at 30% 24%, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.35) 26%, transparent 56%),
          radial-gradient(circle at 75% 78%, rgba(7,30,61,0.9) 0%, transparent 55%),
          radial-gradient(circle at 22% 76%, rgba(56,189,248,0.88) 0%, transparent 58%),
          linear-gradient(145deg, #f0f9ff 0%, #38bdf8 46%, #0b294d 100%);
      "
    >
      <div
        class="absolute top-[11%] left-[18%] w-[38%] h-[22%] rounded-full rotate-[-24deg] blur-[1px]"
        style="background: linear-gradient(180deg, rgba(255,255,255,0.96), rgba(255,255,255,0.1))"
      />
      <div
        class="absolute bottom-[14%] right-[18%] w-[24%] h-[12%] rounded-full rotate-[-18deg] blur-[2px]"
        style="background: rgba(224,242,254,0.5)"
      />
      <div class="absolute inset-0 rounded-[inherit] border border-white/60 dark:border-white/40" />
    </div>
  </div>
</template>
