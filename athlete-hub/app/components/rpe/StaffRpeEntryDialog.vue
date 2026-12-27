<script setup lang="ts">
import type { RpeEventEntries, RpeEventEntry, StaffRpeEntry } from '@/types/api'
import { Loader2 } from 'lucide-vue-next'
import { computed, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import notifications from '@/lib/notificationService'
import { athleteApi } from '../../api/business'
import { getRequestErrorMessage } from '../../utils/getServerErrorMessage'

// I campi numerici (type="number") restituiscono un number: si legge sempre tramite txt()
interface RowDraft {
  rpe: string | number
  minutes: string | number
  notes: string
}

const props = defineProps<{ eventId: number | null }>()
const emit = defineEmits<{ saved: [] }>()
const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()

function txt(v: string | number | null | undefined): string {
  return v == null ? '' : String(v).trim()
}

// Stessi limiti del backend (RpeProcessor)
const MAX_RPE = 10
const MAX_DURATION_MINUTES = 600
// Lunghezza della colonna Notes
const MAX_NOTES_LENGTH = 500

const data = ref<RpeEventEntries | null>(null)
const drafts = reactive<Record<number, RowDraft>>({})
// Valori caricati dal server: si inviano solo le righe modificate rispetto a questi
const initialDrafts: Record<number, RowDraft> = {}
const loading = ref(false)
const saving = ref(false)
const errorMessage = ref('')
const bulkRpe = ref<string | number>('')

// Atleti con modalità Staff: sempre da compilare dallo staff
const staffRows = computed(() => (data.value?.entries ?? []).filter(e => e.delivery === 'Staff'))
// Atleti con link email che non hanno risposto (link inviato ma non compilato, o ancora da creare).
// Se lo staff ha già compilato al loro posto la riga resta visibile e modificabile.
const noReplyRows = computed(() =>
  (data.value?.entries ?? []).filter(e => e.delivery === 'Email' && (e.status !== 'Completed' || e.enteredByStaff)),
)
// RPE già inserito dall'atleta: sola lettura (mai inviato, mai toccato da "Compila tutti")
const athleteRows = computed(() =>
  (data.value?.entries ?? []).filter(e => !e.editable && !staffRows.value.includes(e) && !noReplyRows.value.includes(e)),
)

function initDrafts(payload: RpeEventEntries) {
  Object.keys(drafts).forEach(k => delete drafts[Number(k)])
  Object.keys(initialDrafts).forEach(k => delete initialDrafts[Number(k)])
  for (const e of payload.entries) {
    const draft: RowDraft = {
      rpe: e.rpe != null ? String(e.rpe) : '',
      minutes: String(e.durationMinutes ?? payload.plannedDurationMinutes ?? ''),
      notes: e.notes ?? '',
    }
    drafts[e.athleteId] = draft
    initialDrafts[e.athleteId] = { ...draft }
  }
}

async function load() {
  if (props.eventId == null)
    return
  loading.value = true
  errorMessage.value = ''
  bulkRpe.value = ''
  data.value = null
  try {
    const res = await athleteApi.getEventRpeEntries(props.eventId)
    // In caso di isSuccess = false il messaggio lo mostra già l'interceptor
    if (res.data.isSuccess && res.data.value) {
      data.value = res.data.value
      initDrafts(res.data.value)
    }
  }
  catch (err) {
    notifications.error(getRequestErrorMessage(err) || t('rpe.staffEntry.errors.load'))
  }
  finally {
    loading.value = false
  }
}

watch(() => [open.value, props.eventId] as const, ([isOpen]) => {
  if (isOpen)
    load()
}, { immediate: true })

function draftOf(e: RpeEventEntry): RowDraft {
  return drafts[e.athleteId] ?? { rpe: '', minutes: '', notes: '' }
}

function isRowChanged(e: RpeEventEntry) {
  const d = draftOf(e)
  const initial = initialDrafts[e.athleteId]
  if (!initial)
    return true
  return txt(d.rpe) !== txt(initial.rpe)
    || txt(d.minutes) !== txt(initial.minutes)
    || txt(d.notes) !== txt(initial.notes)
}

// Da inviare: riga modificabile, con RPE, e diversa da quanto già salvato
function isRowFilled(e: RpeEventEntry) {
  return e.editable && txt(draftOf(e).rpe) !== '' && isRowChanged(e)
}

function fillAll() {
  const raw = txt(bulkRpe.value)
  const n = Number(raw)
  if (raw === '' || !Number.isInteger(n) || n < 0 || n > MAX_RPE) {
    errorMessage.value = t('rpe.staffEntry.errors.INVALID_RPE')
    return
  }
  errorMessage.value = ''
  for (const e of [...staffRows.value, ...noReplyRows.value]) {
    const d = drafts[e.athleteId]
    if (d && e.editable && txt(d.rpe) === '')
      d.rpe = String(n)
  }
}

const filledCount = computed(() => [...staffRows.value, ...noReplyRows.value].filter(isRowFilled).length)

function errorFromCode(code: string | undefined) {
  switch (code) {
    case 'RPE_ENTERED_BY_ATHLETE':
    case 'INVALID_RPE':
    case 'INVALID_DURATION':
      return t(`rpe.staffEntry.errors.${code}`, { max: MAX_DURATION_MINUTES })
    case 'INVALID_NOTES':
      return t('rpe.staffEntry.errors.INVALID_NOTES', { max: MAX_NOTES_LENGTH })
    default:
      return t('rpe.staffEntry.errors.generic')
  }
}

async function save() {
  if (props.eventId == null)
    return
  const payload: StaffRpeEntry[] = []
  for (const e of [...staffRows.value, ...noReplyRows.value]) {
    if (!isRowFilled(e))
      continue
    const d = draftOf(e)
    const rpe = Number(txt(d.rpe))
    if (!Number.isInteger(rpe) || rpe < 0 || rpe > MAX_RPE) {
      errorMessage.value = `${e.athleteName}: ${t('rpe.staffEntry.errors.INVALID_RPE')}`
      return
    }
    let durationMinutes: number | null = null
    const rawMinutes = txt(d.minutes)
    if (rawMinutes !== '') {
      durationMinutes = Number(rawMinutes)
      if (!Number.isInteger(durationMinutes) || durationMinutes < 0 || durationMinutes > MAX_DURATION_MINUTES) {
        errorMessage.value = `${e.athleteName}: ${t('rpe.staffEntry.errors.INVALID_DURATION', { max: MAX_DURATION_MINUTES })}`
        return
      }
    }
    const notes = txt(d.notes)
    if (notes.length > MAX_NOTES_LENGTH) {
      errorMessage.value = `${e.athleteName}: ${t('rpe.staffEntry.errors.INVALID_NOTES', { max: MAX_NOTES_LENGTH })}`
      return
    }
    payload.push({
      athleteId: e.athleteId,
      rpe,
      durationMinutes,
      notes: notes || null,
    })
  }

  if (!payload.length) {
    errorMessage.value = t('rpe.staffEntry.errors.nothingToSave')
    return
  }

  errorMessage.value = ''
  saving.value = true
  try {
    const res = await athleteApi.saveStaffRpeEntries(props.eventId, payload)
    if (res.data.isSuccess) {
      notifications.success(t('rpe.staffEntry.saved', { n: payload.length }))
      emit('saved')
      open.value = false
    }
    else {
      errorMessage.value = res.data.error?.message || errorFromCode(res.data.error?.code)
    }
  }
  catch (err: any) {
    // Il backend risponde 400 con il Result nel body: l'interceptor rigetta, il codice sta in response.data.error.code
    const body = err?.response?.data
    errorMessage.value = getRequestErrorMessage(err) || errorFromCode(body?.error?.code ?? body?.code)
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{{ t('rpe.staffEntry.title') }}</DialogTitle>
        <DialogDescription>
          {{ data ? `${data.title}` : t('rpe.staffEntry.description') }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="loading" class="flex items-center justify-center py-10 text-muted-foreground">
        <Loader2 class="size-5 animate-spin" />
      </div>

      <template v-else-if="data">
        <!-- Compila tutti -->
        <div class="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 bg-muted/30 p-3">
          <span class="text-sm font-medium">{{ t('rpe.staffEntry.fillAllPrefix') }}</span>
          <Input
            v-model="bulkRpe"
            type="number"
            min="0"
            :max="MAX_RPE"
            step="1"
            class="h-8 w-20"
            :aria-label="t('rpe.staffEntry.fillAllPrefix')"
            @keydown.enter.prevent="fillAll"
          />
          <Button type="button" variant="secondary" size="sm" @click="fillAll">
            {{ t('rpe.staffEntry.fillAll') }}
          </Button>
          <span v-if="data.targetRpe != null" class="ml-auto text-xs text-muted-foreground">
            {{ t('rpe.targetLabel') }}: {{ data.targetRpe }}/10
          </span>
        </div>

        <div
          v-for="section in [
            { key: 'staff', title: t('rpe.staffEntry.sectionStaff'), rows: staffRows },
            { key: 'noReply', title: t('rpe.staffEntry.sectionNoReply'), rows: noReplyRows },
            { key: 'athlete', title: t('rpe.staffEntry.sectionAthlete'), rows: athleteRows },
          ]" :key="section.key"
        >
          <template v-if="section.rows.length">
            <h3 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {{ section.title }} ({{ section.rows.length }})
            </h3>
            <div class="space-y-2">
              <div
                v-for="row in section.rows"
                :key="row.athleteId"
                class="grid grid-cols-1 items-center gap-2 rounded-lg border border-border/60 p-3 sm:grid-cols-[1fr_5rem_6rem_1.5fr]"
              >
                <span class="truncate text-sm font-semibold">{{ row.athleteName }}</span>
                <template v-if="row.editable">
                  <Input
                    v-model="draftOf(row).rpe"
                    type="number"
                    min="0"
                    :max="MAX_RPE"
                    step="1"
                    class="h-8"
                    :placeholder="t('rpe.staffEntry.rpe')"
                    :aria-label="`${row.athleteName} - ${t('rpe.staffEntry.rpe')}`"
                  />
                  <Input
                    v-model="draftOf(row).minutes"
                    type="number"
                    min="0"
                    :max="MAX_DURATION_MINUTES"
                    step="1"
                    class="h-8"
                    :placeholder="t('rpe.staffEntry.minutes')"
                    :aria-label="`${row.athleteName} - ${t('rpe.staffEntry.minutes')}`"
                  />
                  <Input
                    v-model="draftOf(row).notes"
                    :maxlength="MAX_NOTES_LENGTH"
                    class="h-8"
                    :placeholder="t('rpe.staffEntry.notes')"
                    :aria-label="`${row.athleteName} - ${t('rpe.staffEntry.notes')}`"
                  />
                </template>
                <template v-else>
                  <span class="text-sm font-bold">{{ row.rpe }}/10</span>
                  <span class="text-xs text-muted-foreground">
                    {{ row.durationMinutes != null ? t('rpe.duration.minutes', { n: row.durationMinutes }) : '' }}
                  </span>
                  <span class="text-xs italic text-muted-foreground">{{ t('rpe.staffEntry.readOnly') }}</span>
                </template>
              </div>
            </div>
          </template>
        </div>

        <p v-if="!staffRows.length && !noReplyRows.length && !athleteRows.length" class="py-6 text-center text-sm text-muted-foreground">
          {{ t('rpe.staffEntry.empty') }}
        </p>
      </template>

      <p v-if="errorMessage" class="text-sm text-destructive" role="alert">
        {{ errorMessage }}
      </p>

      <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" :disabled="saving" @click="open = false">
          {{ t('rpe.staffEntry.later') }}
        </Button>
        <Button :disabled="saving || loading || !filledCount" @click="save">
          <Loader2 v-if="saving" class="mr-2 size-4 animate-spin" />
          {{ t('rpe.staffEntry.save', { n: filledCount }) }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
