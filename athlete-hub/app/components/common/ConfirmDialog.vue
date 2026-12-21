<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

const props = withDefaults(defineProps<{
  title: string
  description?: string
  /** Avviso in evidenza sotto il testo (es. "l'operazione è irreversibile") */
  warning?: string
  confirmLabel?: string
  loading?: boolean
  destructive?: boolean
  /** Con `loading` il dialogo non si chiude: né Annulla, né X, né Esc, né clic fuori */
  lockWhileLoading?: boolean
}>(), {
  destructive: true,
})

const emit = defineEmits<{ confirm: [] }>()

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()

const isLocked = computed(() => props.lockWhileLoading && props.loading)

function onOpenChange(value: boolean) {
  if (!isLocked.value)
    open.value = value
}
</script>

<template>
  <Dialog :open="open" @update:open="onOpenChange">
    <!-- La X è il pulsante figlio diretto di DialogContent: bloccata va anche spenta a vista -->
    <DialogContent class="sm:max-w-md" :class="{ '[&>button]:pointer-events-none [&>button]:opacity-30': isLocked }">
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
        <Button variant="ghost" :disabled="isLocked" @click="open = false">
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
