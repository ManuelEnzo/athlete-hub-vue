<script setup lang="ts">
import type { Component, HTMLAttributes } from 'vue'
import { CircleAlert, CircleCheck, CircleX, Info, Minus } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const props = withDefaults(defineProps<{
  status: StatusTone
  label: string
  /** Icona personalizzata; false per nasconderla */
  icon?: Component | false
  class?: HTMLAttributes['class']
}>(), {
  icon: undefined,
})

const tone: Record<StatusTone, { cls: string, icon: Component }> = {
  success: { cls: 'bg-success/12 text-success-ink border-success/25', icon: CircleCheck },
  warning: { cls: 'bg-warning/18 text-warning-ink border-warning/40', icon: CircleAlert },
  danger: { cls: 'bg-danger/12 text-danger-ink border-danger/25', icon: CircleX },
  info: { cls: 'bg-info/12 text-info-ink border-info/25', icon: Info },
  neutral: { cls: 'bg-muted text-muted-foreground border-border', icon: Minus },
}
</script>

<template>
  <span
    data-slot="status-badge"
    :class="cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap', tone[status].cls, props.class)"
  >
    <component :is="icon || tone[status].icon" v-if="icon !== false" class="size-3.5 shrink-0" />
    {{ label }}
  </span>
</template>
