<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { Loader2, User } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface AthleteOption {
  id: number
  firstName?: string | null
  lastName?: string | null
}

const props = defineProps<{
  athletes: AthleteOption[]
  loading?: boolean
  placeholder?: string
  /** Se valorizzata, aggiunge in testa l'opzione "tutti" (valore null) */
  allLabel?: string
  class?: HTMLAttributes['class']
}>()

const model = defineModel<number | null>({ required: true })

const { t } = useI18n()
</script>

<template>
  <div :class="cn('flex items-center gap-2 w-full sm:w-auto', props.class)">
    <Loader2 v-if="loading" class="size-4 shrink-0 animate-spin text-muted-foreground" />
    <Select v-model="model">
      <SelectTrigger class="h-9 w-full sm:w-56 text-sm border-border/60 font-medium">
        <div class="flex items-center gap-2 min-w-0">
          <User class="size-3.5 text-muted-foreground shrink-0" />
          <SelectValue :placeholder="placeholder ?? allLabel ?? t('measurements.validation.selectAthlete')" />
        </div>
      </SelectTrigger>
      <SelectContent>
        <SelectItem v-if="allLabel" :value="null">
          {{ allLabel }}
        </SelectItem>
        <SelectItem v-for="athlete in athletes" :key="athlete.id" :value="athlete.id">
          {{ athlete.firstName }} {{ athlete.lastName }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>
