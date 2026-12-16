<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

/**
 * Contenitore per tabelle larghe.
 * - Sotto `md`, se c'è lo slot `mobile` mostra quello (layout a card) al posto della tabella.
 * - Altrimenti la tabella scorre in orizzontale dentro il proprio riquadro,
 *   senza allargare la pagina.
 */
const props = defineProps<{
  /** Larghezza minima della tabella prima dello scroll, es. "640px" */
  minWidth?: string
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <div data-slot="responsive-table" :class="cn('w-full min-w-0', props.class)">
    <div v-if="$slots.mobile" class="md:hidden">
      <slot name="mobile" />
    </div>
    <div
      class="w-full overflow-x-auto overscroll-x-contain"
      :class="{ 'hidden md:block': $slots.mobile }"
    >
      <div :style="{ minWidth: minWidth ?? '640px' }">
        <slot />
      </div>
    </div>
  </div>
</template>
