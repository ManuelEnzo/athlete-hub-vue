<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { Loader2 } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { cn } from '@/lib/utils'

const props = defineProps<{
  label?: string
  class?: HTMLAttributes['class']
}>()

const { t } = useI18n()
</script>

<template>
  <div
    data-slot="loading-state"
    role="status"
    aria-live="polite"
    :class="cn('flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground', props.class)"
  >
    <Loader2 class="size-8 animate-spin text-primary" />
    <span class="text-xs font-medium">{{ label ?? t('common.loading') }}</span>
  </div>
</template>
