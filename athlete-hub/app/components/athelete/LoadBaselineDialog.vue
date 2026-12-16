<script setup lang="ts">
import type { AthleteLoadBaseline } from '@/types/api'
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import notifications from '@/lib/notificationService'
import { athleteApi } from '~/api/business'

// Storico di carico dichiarato: con 3+ settimane l'ACWR è disponibile subito (stimato).
const props = defineProps<{ athleteId: number }>()
const emit = defineEmits<{ saved: [] }>()
const open = defineModel<boolean>('open', { default: false })
const { t } = useI18n()

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const form = reactive<AthleteLoadBaseline>({ sessionsPerWeek: 3, sessionMinutes: 60, rpe: 6, weeks: 4, endDate: today() })
const exists = ref(false)
const saving = ref(false)
const loading = ref(false)

const weeklyLoad = computed(() => Math.round((Number(form.sessionsPerWeek) || 0) * (Number(form.sessionMinutes) || 0) * (Number(form.rpe) || 0)))

const valid = computed(() =>
  form.sessionsPerWeek >= 0.5 && form.sessionsPerWeek <= 14
  && form.sessionMinutes >= 5 && form.sessionMinutes <= 600
  && form.rpe >= 1 && form.rpe <= 10
  && form.weeks >= 1 && form.weeks <= 8
  && !!form.endDate && form.endDate <= today())

async function load() {
  loading.value = true
  try {
    const res = await athleteApi.getLoadBaseline(props.athleteId)
    const b = res.data.isSuccess ? res.data.value : null
    exists.value = !!b
    if (b)
      Object.assign(form, { ...b, endDate: String(b.endDate).slice(0, 10) })
    else
      Object.assign(form, { sessionsPerWeek: 3, sessionMinutes: 60, rpe: 6, weeks: 4, endDate: today() })
  }
  catch {
    exists.value = false
  }
  finally {
    loading.value = false
  }
}

watch(open, (v) => {
  if (v)
    load()
})

async function save() {
  if (!valid.value) {
    notifications.error(t('loadBaseline.invalid'))
    return
  }
  saving.value = true
  try {
    const res = await athleteApi.setLoadBaseline(props.athleteId, {
      sessionsPerWeek: Number(form.sessionsPerWeek),
      sessionMinutes: Number(form.sessionMinutes),
      rpe: Number(form.rpe),
      weeks: Number(form.weeks),
      endDate: form.endDate,
    })
    if (!res.data.isSuccess)
      throw new Error(res.data.error?.message)
    notifications.success(t('loadBaseline.saved'))
    open.value = false
    emit('saved')
  }
  catch {
    notifications.error(t('loadBaseline.saveError'))
  }
  finally {
    saving.value = false
  }
}

async function remove() {
  saving.value = true
  try {
    await athleteApi.clearLoadBaseline(props.athleteId)
    notifications.success(t('loadBaseline.removed'))
    open.value = false
    emit('saved')
  }
  catch {
    notifications.error(t('loadBaseline.saveError'))
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-[520px]">
      <DialogHeader>
        <DialogTitle>{{ t('loadBaseline.title') }}</DialogTitle>
        <DialogDescription>{{ t('loadBaseline.description') }}</DialogDescription>
      </DialogHeader>

      <div class="grid grid-cols-2 gap-4 py-2" :class="{ 'opacity-60 pointer-events-none': loading }">
        <div class="flex flex-col gap-1.5">
          <Label for="lb-sessions">{{ t('loadBaseline.sessionsPerWeek') }}</Label>
          <Input id="lb-sessions" v-model.number="form.sessionsPerWeek" type="number" min="0.5" max="14" step="0.5" />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="lb-minutes">{{ t('loadBaseline.sessionMinutes') }}</Label>
          <Input id="lb-minutes" v-model.number="form.sessionMinutes" type="number" min="5" max="600" step="5" />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="lb-rpe">{{ t('loadBaseline.rpe') }}</Label>
          <Input id="lb-rpe" v-model.number="form.rpe" type="number" min="1" max="10" step="0.5" />
        </div>
        <div class="flex flex-col gap-1.5">
          <Label for="lb-weeks">{{ t('loadBaseline.weeks') }}</Label>
          <Input id="lb-weeks" v-model.number="form.weeks" type="number" min="1" max="8" step="1" />
        </div>
        <div class="flex flex-col gap-1.5 col-span-2">
          <Label for="lb-end">{{ t('loadBaseline.endDate') }}</Label>
          <Input id="lb-end" v-model="form.endDate" type="date" :max="today()" />
          <p class="text-xs text-muted-foreground">
            {{ t('loadBaseline.endDateHint') }}
          </p>
        </div>
        <p class="col-span-2 text-xs text-muted-foreground">
          {{ t('loadBaseline.weeklyLoad', { load: weeklyLoad }) }}
          <span v-if="form.weeks < 3" class="block text-warning-ink">{{ t('loadBaseline.shortHint') }}</span>
        </p>
      </div>

      <DialogFooter class="gap-2 sm:justify-between">
        <Button v-if="exists" variant="ghost" class="text-danger-ink" :disabled="saving" @click="remove">
          {{ t('loadBaseline.remove') }}
        </Button>
        <span v-else />
        <div class="flex gap-2">
          <Button variant="outline" :disabled="saving" @click="open = false">
            {{ t('common.cancel') }}
          </Button>
          <Button :disabled="saving || !valid" @click="save">
            {{ t('common.save') }}
          </Button>
        </div>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
