<script setup lang="ts">
import type { Night } from '@/lib/italianDay'
import { computed, ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { athleteApi } from '@/api/business'
import { keepNight, nightDayLabel, selectableNights } from '@/lib/italianDay'
import notifications from '@/lib/notificationService'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getServerErrorMessage } from '~/utils/getServerErrorMessage'

definePageMeta({ layout: 'blank', auth: false })

const { t, locale } = useI18n()
const route = useRoute()
const router = useRouter()

const token = (route.query.token as string) || null
const loading = ref(false)
const submitted = ref(false)

// L'elenco non cambia sotto gli occhi di chi sta compilando: si ricalcola solo quando la pagina torna visibile
const nights = ref(selectableNights())

function nightLabel({ date, wakeDate }: Night) {
  const twoMonths = date.slice(0, 7) !== wakeDate.slice(0, 7)
  return t('sleep.questionnaire.night', {
    from: nightDayLabel(date, locale.value, twoMonths),
    to: nightDayLabel(wakeDate, locale.value, true),
  })
}

const form = reactive({
  date: nights.value[0]!.date,
  hoursSlept: '' as string,
  sleepQuality: '' as string,
  notes: '' as string,
})

const selectedNightLabel = computed(() => nightLabel(nights.value.find(night => night.date === form.date)!))

useEventListener(document, 'visibilitychange', () => {
  if (document.visibilityState !== 'visible' || submitted.value)
    return
  nights.value = selectableNights()
  form.date = keepNight(form.date, nights.value)
})

function validate() {
  // Athlete ID is no longer required or submitted
  // Un campo numerico restituisce un numero: lo 0 è un valore scritto, non un campo vuoto
  if (String(form.hoursSlept) === '') {
    notifications.error(t('sleep.questionnaire.errors.requireHours'))
    return false
  }
  const hours = Number(form.hoursSlept)
  if (!(hours > 0 && hours <= 24)) {
    notifications.error(t('sleep.questionnaire.errors.hoursRange'))
    return false
  }
  if (String(form.sleepQuality) === '') {
    notifications.error(t('sleep.questionnaire.errors.requireQuality'))
    return false
  }
  const q = Number(form.sleepQuality)
  if (isNaN(q) || q < 0 || q > 100) {
    notifications.error(t('sleep.questionnaire.errors.qualityRange'))
    return false
  }
  return true
}

async function submitForm() {
  if (!validate()) return
  loading.value = true

  const payload = {
    Token: token ?? null,
    Date: form.date,
    HoursSlept: Number(form.hoursSlept),
    SleepQuality: Number(form.sleepQuality),
    Notes: form.notes || null,
  }

  try {
    await athleteApi.submitQuestionnaire(payload)
    submitted.value = true
    notifications.success(t('sleep.questionnaire.success'))
  }
  catch (e: any) {
    const msg = getServerErrorMessage(e) || e?.message || t('sleep.questionnaire.errors.sending')
    notifications.error(msg)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="max-w-md mx-auto p-4 min-h-[60vh] flex items-center justify-center">
    <Card class="w-full">
      <CardHeader>
        <CardTitle class="text-lg font-bold">{{ t('sleep.questionnaire.title') }}</CardTitle>
      </CardHeader>

      <CardContent class="space-y-4">
        <p class="text-sm text-muted-foreground">{{ t('sleep.questionnaire.description') }}</p>

        <div>
          <Label for="night" class="text-xs">{{ t('sleep.questionnaire.nightLabel') }}</Label>
          <select
            id="night"
            v-model="form.date"
            :disabled="submitted"
            class="w-full h-9 px-2 rounded-md bg-background border border-input text-sm"
          >
            <option v-for="night in nights" :key="night.date" :value="night.date">
              {{ nightLabel(night) }}
            </option>
          </select>
          <!-- Sul telefono il campo chiuso taglia il testo: la notte scelta va letta per intero -->
          <p class="mt-1 text-xs text-muted-foreground">
            {{ selectedNightLabel }}
          </p>
        </div>

        <div>
          <Label class="text-xs">{{ t('sleep.fields.hoursSlept') }}</Label>
          <Input v-model="form.hoursSlept" type="number" min="0" max="24" step="0.1" placeholder="7.5" />
        </div>

        <div>
          <Label class="text-xs">{{ t('sleep.fields.sleepQuality') }}</Label>
          <Input v-model="form.sleepQuality" type="number" min="0" max="100" step="1" placeholder="70" />
        </div>

        <div>
          <Label class="text-xs">{{ t('sleep.notes') }}</Label>
          <textarea v-model="form.notes" maxlength="1000" class="w-full p-2 rounded-md bg-background border border-input" rows="4" />
        </div>
      </CardContent>

      <CardFooter class="p-4">
        <Button class="w-full" :disabled="loading || submitted" @click="submitForm">
          {{ submitted ? t('sleep.questionnaire.sent') : t('sleep.questionnaire.submit') }}
        </Button>
      </CardFooter>
    </Card>
  </div>
</template>

<style scoped></style>
