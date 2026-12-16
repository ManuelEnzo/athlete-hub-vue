<script setup lang="ts">
import type { Component, HTMLAttributes } from 'vue'
import { TrendingDown, TrendingUp } from 'lucide-vue-next'
import SparklineChart from '@/components/charts/SparklineChart.vue'
import { cn } from '@/lib/utils'

const props = defineProps<{
  label: string
  value: string | number
  icon?: Component
  /** Variazione già formattata, es. "+12%" */
  delta?: string
  deltaPositive?: boolean
  hint?: string
  spark?: (number | null)[]
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div
    data-slot="stat-card"
    :class="cn('rounded-xl border border-border bg-card p-4 shadow-sm flex flex-col gap-2 min-w-0', props.class)"
  >
    <div class="flex items-start justify-between gap-3">
      <p class="text-xs font-medium text-muted-foreground leading-snug">
        {{ label }}
      </p>
      <div v-if="icon" class="flex items-center justify-center size-8 shrink-0 rounded-lg bg-primary/10 text-primary">
        <component :is="icon" class="size-4" />
      </div>
    </div>
    <p class="text-2xl sm:text-3xl font-bold tracking-tight text-foreground tabular-nums leading-none">
      {{ value }}
    </p>
    <div v-if="delta || hint" class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <span
        v-if="delta"
        class="inline-flex items-center gap-1 font-semibold"
        :class="deltaPositive ? 'text-success-ink' : 'text-danger-ink'"
      >
        <component :is="deltaPositive ? TrendingUp : TrendingDown" class="size-3.5" />
        {{ delta }}
      </span>
      <span v-if="hint" class="text-muted-foreground">{{ hint }}</span>
    </div>
    <SparklineChart v-if="spark?.length" :data="spark" :height="36" class="mt-1" />
    <slot />
  </div>
</template>
