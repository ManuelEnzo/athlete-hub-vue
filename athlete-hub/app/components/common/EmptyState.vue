<script setup lang="ts">
import type { Component, HTMLAttributes } from 'vue'
import { Inbox } from 'lucide-vue-next'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  icon?: Component
  /** Versione compatta per card e grafici */
  compact?: boolean
  class?: HTMLAttributes['class']
}>(), {
  icon: () => Inbox,
})
</script>

<template>
  <div
    data-slot="empty-state"
    :class="cn(
      'flex flex-col items-center justify-center gap-3 text-center',
      compact ? 'py-8 px-4' : 'py-16 px-6',
      props.class,
    )"
  >
    <div
      class="flex items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/20 text-muted-foreground/50"
      :class="compact ? 'size-10' : 'size-14'"
    >
      <component :is="icon" :class="compact ? 'size-4' : 'size-6'" />
    </div>
    <div class="space-y-1 max-w-sm">
      <p class="text-sm font-semibold text-muted-foreground">
        {{ title }}
      </p>
      <p v-if="description" class="text-xs text-muted-foreground/80">
        {{ description }}
      </p>
    </div>
    <slot name="action" />
  </div>
</template>
