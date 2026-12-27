<script setup lang="ts">
import type { RpeLinkQueueResponseDto, RpeLinkQueueSubmitRpeDto } from '../../types/api'
import { Calendar, Loader2, Send, User } from 'lucide-vue-next'
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import notifications from '@/lib/notificationService'
import { athleteApi } from '../../api/business'
import { getServerErrorCode } from '../../utils/getServerErrorCode'
import { getServerErrorMessage } from '../../utils/getServerErrorMessage'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../ui/card'

import { Separator } from '../ui/separator'

const _props = defineProps<{
  token: string
}>()

const { t } = useI18n()
const route = useRoute()
const router = useRouter()

// Token e stati
const rpeToken = route.params.token as string
const loading = ref(false)
const fetchingData = ref(true)
const submitted = ref(false)
const sessionInfo = ref<RpeLinkQueueResponseDto | null>(null)

// Errore che impedisce di compilare: il messaggio del server diventa il titolo della pagina
// retryable: caricamento fallito per rete o server, il link può essere buono
const linkError = ref<{ code?: string, message?: string, retryable?: boolean } | null>(null)
const ALREADY_DONE_CODES = ['ALREADY_COMPLETED', 'ALREADY_SUBMITTED']
const LINK_ERROR_CODES = [...ALREADY_DONE_CODES, 'TOKEN_EXPIRED', 'TOKEN_NOT_FOUND']

const RPE_VALUES = Array.from({ length: 11 }, (_, i) => i)

const canRetry = computed(() => !linkError.value || !!linkError.value.retryable)
const errorTitle = computed(() => {
  if (canRetry.value)
    return t('rpe.error.loadFailed')
  if (linkError.value?.message)
    return linkError.value.message
  return linkError.value?.code === 'TOKEN_NOT_FOUND' ? t('rpe.error.invalidToken') : t('rpe.error.loadFailed')
})

const form = reactive({
  // null finché l'atleta non sceglie
  rpeValue: null as number | null,
  notes: '',
  // minuti effettivi; stringa vuota = usa la durata pianificata
  durationMinutes: '' as number | string | null,
})

const MAX_DURATION_MINUTES = 600
const durationError = ref('')

// Normalizza il campo: vuoto -> null; altrimenti il numero (può essere fuori range)
function parseDuration(): number | null {
  const v = form.durationMinutes
  if (v === '' || v === null || v === undefined)
    return null
  return Number(v)
}

function validateDuration(): boolean {
  const d = parseDuration()
  if (d !== null && (!Number.isInteger(d) || d < 0 || d > MAX_DURATION_MINUTES)) {
    durationError.value = t('rpe.validation.duration')
    return false
  }
  durationError.value = ''
  return true
}

function getRpeLabel(val: number) {
  if (val === 0)
    return t('rpe.labels.0')
  if (val <= 2)
    return t('rpe.labels.2')
  if (val <= 4)
    return t('rpe.labels.4')
  if (val <= 6)
    return t('rpe.labels.6')
  if (val <= 8)
    return t('rpe.labels.8')
  if (val <= 9.5)
    return t('rpe.labels.9')
  return t('rpe.labels.10')
}

// ---------------- API ----------------

async function fetchSessionDetails() {
  fetchingData.value = true
  linkError.value = null
  try {
    const res = await athleteApi.getAllInfoFromToken(rpeToken)
    sessionInfo.value = res.data.value
    // Precompila con la durata pianificata (vuoto se non impostata)
    form.durationMinutes = sessionInfo.value?.plannedDurationMinutes ?? ''
  }
  catch (err) {
    const code = getServerErrorCode(err)
    const status = (err as { response?: { status?: number } })?.response?.status ?? 0
    linkError.value = { code, message: getServerErrorMessage(err), retryable: !code || status >= 500 }
    notifications.error(errorTitle.value)
  }
  finally {
    fetchingData.value = false
  }
}

async function submitRpe() {
  if (form.rpeValue === null) {
    notifications.error(t('rpe.validation.range'))
    return
  }

  if (!validateDuration())
    return

  loading.value = true
  try {
    const payload: RpeLinkQueueSubmitRpeDto = {
      tokenId: rpeToken,
      rpeValue: form.rpeValue,
      notes: form.notes,
      durationMinutes: parseDuration(),
    }
    await athleteApi.submitRpe(payload)
    submitted.value = true
    notifications.success(t('rpe.success.sent'))
  }
  catch (err) {
    // Include il messaggio del backend (es. INVALID_DURATION)
    const code = getServerErrorCode(err)
    const msg = getServerErrorMessage(err) || t('rpe.error.sending')
    if (code === 'INVALID_DURATION')
      durationError.value = msg
    // Link non più utilizzabile: il modulo lascia il posto al messaggio
    if (code && LINK_ERROR_CODES.includes(code)) {
      linkError.value = { code, message: msg }
      sessionInfo.value = null
    }
    notifications.error(msg)
  }
  finally {
    loading.value = false
  }
}

onMounted(() => {
  if (!rpeToken) {
    notifications.error(t('rpe.error.invalidToken'))
    router.push('/login')
  }
  else {
    fetchSessionDetails()
  }
})
</script>

<template>
  <div class="max-w-md mx-auto p-4 min-h-[60vh] flex items-center justify-center">
    <div v-if="fetchingData" class="text-center space-y-4">
      <Loader2 class="h-10 w-10 animate-spin text-primary mx-auto" />
      <p class="text-muted-foreground animate-pulse">
        {{ t('common.loading') }}...
      </p>
    </div>

    <Transition name="expand">
      <Card v-if="!fetchingData && sessionInfo" class="w-full border-primary/20 shadow-lg overflow-hidden">
        <CardHeader class="bg-muted/30 pb-6">
          <CardTitle class="text-primary flex items-center gap-2">
            <Send class="h-5 w-5" />
            {{ t('rpe.title') }}
          </CardTitle>

          <div class="mt-4 space-y-2 bg-background/50 p-3 rounded-lg border border-primary/10">
            <div class="flex items-center gap-2 text-sm font-bold">
              <User class="h-4 w-4 text-primary" />
              {{ sessionInfo.athleteFullName }}
            </div>
            <Separator />
            <div class="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar class="h-4 w-4" />
              {{ sessionInfo.eventName }}
            </div>
          </div>
        </CardHeader>

        <CardContent class="space-y-6 pt-6">
          <p class="text-sm text-muted-foreground italic">
            {{ t('rpe.description') }}
          </p>

          <fieldset class="space-y-4" :disabled="submitted" aria-describedby="rpe-effort">
            <legend class="sr-only">
              {{ t('rpe.fields.rpe') }} (0-10)
            </legend>
            <div class="flex justify-between items-end" aria-hidden="true">
              <span class="text-xs font-semibold uppercase text-muted-foreground ml-1">
                {{ t('rpe.fields.rpe') }} (0-10)
              </span>
              <span class="text-2xl font-bold text-primary">{{ form.rpeValue ?? '–' }}</span>
            </div>

            <div>
              <div class="grid grid-cols-6 gap-2">
                <label v-for="value in RPE_VALUES" :key="value" class="cursor-pointer">
                  <input
                    v-model="form.rpeValue"
                    type="radio" name="rpe-value"
                    :value="value"
                    class="peer sr-only"
                  >
                  <span class="flex h-11 items-center justify-center rounded-md border border-input bg-background text-sm font-semibold transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-disabled:opacity-50">
                    {{ value }}
                  </span>
                </label>
              </div>

              <!-- Sempre presente: così la lettura dello schermo annuncia l'etichetta scelta -->
              <div id="rpe-effort" class="flex justify-center" aria-live="polite">
                <Badge v-if="form.rpeValue !== null" variant="secondary" class="mt-4 text-[10px] font-bold uppercase">
                  {{ getRpeLabel(form.rpeValue) }}
                </Badge>
              </div>
            </div>
          </fieldset>

          <div class="space-y-2">
            <label for="rpe-duration" class="text-xs font-semibold uppercase text-muted-foreground ml-1">
              {{ t('rpe.fields.duration') }}
            </label>
            <input
              id="rpe-duration"
              v-model.number="form.durationMinutes"
              type="number" min="0" max="600" step="1"
              inputmode="numeric"
              :disabled="submitted"
              :class="durationError ? 'border-destructive' : 'border-input'"
              class="w-full p-2 rounded-md bg-background border focus:ring-1 focus:ring-primary transition-all text-sm"
              @input="durationError = ''"
            >
            <p v-if="durationError" class="text-xs text-destructive ml-1" role="alert">
              {{ durationError }}
            </p>
            <p v-else class="text-[11px] text-muted-foreground ml-1">
              {{ t('rpe.fields.durationHint') }}
            </p>
          </div>

          <div class="space-y-2">
            <label class="text-xs font-semibold uppercase text-muted-foreground ml-1">
              {{ t('rpe.fields.notes') }}
            </label>
            <textarea
              v-model="form.notes"
              maxlength="500"
              :placeholder="t('rpe.fields.notesPlaceholder')"
              :disabled="submitted"
              class="w-full min-h-[80px] p-3 rounded-md bg-background border border-input focus:ring-1 focus:ring-primary transition-all resize-none text-sm"
            />
          </div>
        </CardContent>

        <CardFooter class="flex flex-col gap-3 bg-muted/30 p-4">
          <Button
            class="w-full"
            :disabled="loading || submitted || form.rpeValue === null"
            @click="submitRpe"
          >
            <Loader2 v-if="loading" class="mr-2 h-4 w-4 animate-spin" />
            {{ submitted ? t('rpe.buttons.sent') : t('rpe.buttons.submit') }}
          </Button>

          <p v-if="submitted" class="text-[11px] text-center text-success-ink font-medium">
            {{ t('rpe.success.details') }}
          </p>
        </CardFooter>
      </Card>
    </Transition>

    <div v-if="!fetchingData && !sessionInfo" class="text-center space-y-4">
      <div class="bg-destructive/10 p-6 rounded-full inline-block">
        <User class="h-10 w-10 text-destructive" />
      </div>
      <h2 class="text-xl font-bold">
        {{ errorTitle }}
      </h2>
      <Button v-if="canRetry" @click="fetchSessionDetails">
        {{ t('rpe.error.retry') }}
      </Button>
      <p v-else-if="!ALREADY_DONE_CODES.includes(linkError?.code ?? '')" class="text-muted-foreground text-sm">
        {{ t('rpe.error.contactCoach') }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.expand-enter-active, .expand-leave-active {
  transition: all 0.3s ease-in-out;
  max-height: 600px;
  overflow: hidden;
}
.expand-enter-from, .expand-leave-to {
  max-height: 0;
  opacity: 0;
  transform: translateY(-10px);
}
</style>
