<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

withDefaults(defineProps<{
  title: string
  description?: string
  /** Avviso in evidenza sotto il testo (es. "l'operazione è irreversibile") */
  warning?: string
  confirmLabel?: string
  loading?: boolean
  destructive?: boolean
}>(), {
  destructive: true,
})

const emit = defineEmits<{ confirm: [] }>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription v-if="description">
          {{ description }}
        </DialogDescription>
      </DialogHeader>
      <div v-if="$slots.default || warning" class="space-y-2">
        <div v-if="$slots.default" class="text-sm">
          <slot />
        </div>
        <p v-if="warning" class="text-xs text-destructive">
          {{ warning }}
        </p>
      </div>
      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" @click="open = false">
          {{ t('common.cancel') }}
        </Button>
        <Button :variant="destructive ? 'destructive' : 'default'" :disabled="loading" @click="emit('confirm')">
          <Loader2 v-if="loading" class="mr-2 size-4 animate-spin" />
          {{ confirmLabel ?? t('common.delete') }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
