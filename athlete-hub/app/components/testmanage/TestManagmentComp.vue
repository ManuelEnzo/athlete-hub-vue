<script setup lang="ts">
import type {
  MetricDto,
  TestDefinitionDto,
  TestManagementCreateRequest,
} from '~/types/api'
import {
  Hash,
  Layers,
  Loader2,
  Pencil,
  PlusCircle,
  Ruler,
  Save,
  Timer,
  Trash2,
} from 'lucide-vue-next'
import { onMounted, ref } from 'vue'

import { useI18n } from 'vue-i18n'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { Textarea } from '@/components/ui/textarea'
import notifications from '@/lib/notificationService'

import { athleteApi } from '~/api/business'
import { MetricDataType } from '~/types/api'
import { getServerErrorMessage } from '~/utils/getServerErrorMessage'
import { isSecondsTime, parseTestValue, testValueInputMode } from '~/utils/testValue'

const { t } = useI18n()

// ---------------- STATE ----------------
const tests = ref<TestDefinitionDto[]>([])
const loading = ref(false)
const isFormVisible = ref(false)
const editingId = ref<number | null>(null)

const saving = ref(false)

const testToDelete = ref<TestDefinitionDto | null>(null)
const isDeleteDialogOpen = ref(false)

// ---------------- FORM ----------------
// Nel modulo il valore standard è il testo digitato: la virgola decimale si converte al salvataggio
type MetricForm = Omit<MetricDto, 'standardValue'> & { standardValue: string | number | null }

// Metriche per cui il preparatore ha scelto il verso: il tipo non lo cambia più
const chosenDirection = new WeakSet<MetricForm>()

const form = ref<Omit<TestManagementCreateRequest, 'metrics'> & { metrics: MetricForm[] }>({
  name: '',
  description: '',
  metrics: [],
})

// ---------------- FETCH ----------------
async function fetchTests() {
  loading.value = true
  try {
    const res = await athleteApi.testDefGetAllDefinitions()
    if (res.data.isSuccess) {
      tests.value = res.data.value ?? []
    }
  }
  catch {
    notifications.error(t('common.error'))
  }
  finally {
    loading.value = false
  }
}

// ---------------- METRICS ----------------
function addMetric() {
  form.value.metrics.push({
    id: 0,
    name: '',
    unit: '',
    dataType: MetricDataType.Numeric,
    standardValue: null,
    isBetterHigher: true,
    normativeDataRef: '',
    formula: '',
  })
}

function removeMetric(index: number) {
  form.value.metrics.splice(index, 1)
}

// Sulle metriche nuove il tipo "Tempo" propone "Più basso"
function suggestDirection(metric: MetricForm) {
  if (metric.id === 0 && !chosenDirection.has(metric))
    metric.isBetterHigher = metric.dataType !== MetricDataType.Time
}

// ---------------- FORM MANAGEMENT ----------------
function resetForm() {
  form.value = { name: '', description: '', metrics: [] }
  editingId.value = null
  isFormVisible.value = false
}

async function saveTest() {
  if (!form.value.name || form.value.metrics.length === 0) {
    notifications.error(t('tests.validationError'))
    return
  }

  if (saving.value)
    return

  const metrics: MetricDto[] = []
  for (const [index, metric] of form.value.metrics.entries()) {
    // Stesse regole della griglia dei risultati: i tempi in secondi accettano anche minuti:secondi
    const standard = parseTestValue(String(metric.standardValue ?? ''), metric)
    if (!standard.ok) {
      const name = metric.name.trim()
      const example = t(isSecondsTime(metric) ? 'testManagement.standardExampleTime' : 'testManagement.standardExample')
      notifications.error(name
        ? t('testManagement.invalidStandardValue', { metric: name, example })
        : t('testManagement.invalidStandardValueAt', { position: index + 1, example }))
      return
    }
    metrics.push({ ...metric, standardValue: standard.value })
  }
  const request: TestManagementCreateRequest = { ...form.value, metrics }

  saving.value = true
  try {
    const res = editingId.value
      ? await athleteApi.testDefUpdate(editingId.value, request)
      : await athleteApi.testDefCreate(request)

    if (res.data.isSuccess) {
      notifications.success(t('tests.saveSuccess'))
      resetForm()
      fetchTests()
    }
    else {
      notifications.error(res.data.error?.message || t('common.error'))
    }
  }
  catch (error) {
    notifications.error(getServerErrorMessage(error) || t('common.error'))
  }
  finally {
    saving.value = false
  }
}

function editTest(test: TestDefinitionDto) {
  editingId.value = test.id
  form.value = {
    name: test.name,
    description: test.description ?? '',
    metrics: test.metrics.map(m => ({ ...m })),
  }
  isFormVisible.value = true
}

// ---------------- DELETE ----------------
async function confirmDelete() {
  if (!testToDelete.value)
    return

  loading.value = true
  try {
    const res = await athleteApi.testDefDelete(testToDelete.value.id)

    if (res.data.isSuccess) {
      notifications.success(t('tests.deleteSuccess'))
      tests.value = tests.value.filter(
        t => t.id !== testToDelete.value!.id,
      )
    }
    else {
      notifications.error(res.data.error?.message || t('common.error'))
    }
  }
  catch (error) {
    notifications.error(getServerErrorMessage(error) || t('common.error'))
  }
  finally {
    isDeleteDialogOpen.value = false
    testToDelete.value = null
    loading.value = false
  }
}

onMounted(fetchTests)
</script>

<template>
  <div class="min-h-screen">
    <!-- HEADER -->
    <div class="flex flex-wrap items-center justify-between pb-6 gap-4">
      <div>
        <h2 class="text-2xl font-bold tracking-tight">
          {{ t('tests.pageTitle') }}
        </h2>
        <p class="text-sm text-muted-foreground italic">
          {{ t('tests.configureProtocol') }}
        </p>
      </div>

      <Button
        :variant="isFormVisible ? 'secondary' : 'default'"
        :disabled="saving"
        @click="isFormVisible ? resetForm() : isFormVisible = true"
      >
        <PlusCircle v-if="!isFormVisible" class="h-4 w-4 mr-2" />
        {{ isFormVisible ? t('common.cancel') : t('tests.newTest') }}
      </Button>
    </div>

    <!-- FORM -->
    <div v-if="isFormVisible" class="mb-8 animate-in fade-in slide-in-from-top-4 duration-200">
      <Card class="border-2 shadow-lg">
        <CardHeader>
          <CardTitle class="text-lg font-bold">
            {{ editingId ? t('tests.editTest') : t('tests.newTest') }}
          </CardTitle>
        </CardHeader>

        <CardContent class="space-y-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <label class="text-xs font-bold uppercase text-muted-foreground">
                {{ t('tests.testName') }}
              </label>
              <Input v-model="form.name" :disabled="saving" />
            </div>

            <div class="space-y-2">
              <label class="text-xs font-bold uppercase text-muted-foreground">
                {{ t('tests.description') }}
              </label>
              <Textarea v-model="form.description" rows="1" :disabled="saving" />
            </div>
          </div>

          <!-- METRICS -->
          <div class="space-y-4 pt-4 border-t">
            <div class="flex items-center justify-between">
              <h3 class="text-md font-semibold flex items-center gap-2">
                <Ruler class="h-4 w-4" />
                {{ t('tests.metrics') }}
              </h3>

              <Button type="button" variant="outline" size="sm" :disabled="saving" @click="addMetric">
                <PlusCircle class="h-4 w-4 mr-2" />
                {{ t('tests.addMetric') }}
              </Button>
            </div>

            <div
              v-if="form.metrics.length === 0"
              class="text-center py-6 border rounded-lg bg-muted/10 text-muted-foreground text-sm"
            >
              {{ t('testManagement.noMetrics') }}
            </div>

            <div
              v-for="(metric, index) in form.metrics" :key="index"
              class="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 border rounded-lg bg-card items-end shadow-sm"
            >
              <div class="md:col-span-3 space-y-1">
                <label class="text-[10px] font-bold uppercase text-muted-foreground">
                  {{ t('tests.metricName') }}
                </label>
                <Input v-model="metric.name" :disabled="saving" />
              </div>

              <div class="md:col-span-2 space-y-1">
                <label class="text-[10px] font-bold uppercase text-muted-foreground">
                  {{ t('tests.unit') }}
                </label>
                <Input v-model="metric.unit" :disabled="saving" />
              </div>

              <div class="md:col-span-2 space-y-1">
                <label class="text-[10px] font-bold uppercase text-muted-foreground">
                  {{ t('tests.dataType') }}
                </label>
                <Select v-model="metric.dataType" :disabled="saving" @update:model-value="suggestDirection(metric)">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem :value="MetricDataType.Numeric">
                      <div class="flex items-center gap-2">
                        <Hash class="h-3 w-3" /> {{ t('testManagement.metricTypeNumber') }}
                      </div>
                    </SelectItem>
                    <SelectItem :value="MetricDataType.Time">
                      <div class="flex items-center gap-2">
                        <Timer class="h-3 w-3" /> {{ t('testManagement.metricTypeTime') }}
                      </div>
                    </SelectItem>
                    <SelectItem :value="MetricDataType.LevelStep">
                      <div class="flex items-center gap-2">
                        <Layers class="h-3 w-3" /> {{ t('testManagement.metricTypeLevel') }}
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div class="md:col-span-2 space-y-1">
                <label class="text-[10px] font-bold uppercase text-muted-foreground">
                  {{ t('testManagement.betterResult') }}
                </label>
                <Select
                  :model-value="metric.isBetterHigher == null ? undefined : metric.isBetterHigher ? 'higher' : 'lower'"
                  :disabled="saving"
                  @update:model-value="metric.isBetterHigher = $event === 'higher'"
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="higher" @select="chosenDirection.add(metric)">
                      {{ t('testManagement.higher') }}
                    </SelectItem>
                    <SelectItem value="lower" @select="chosenDirection.add(metric)">
                      {{ t('testManagement.lower') }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div class="md:col-span-2 space-y-1">
                <label class="text-[10px] font-bold uppercase text-muted-foreground">
                  {{ t('tests.standardValue') }}
                </label>
                <Input v-model="metric.standardValue" type="text" :inputmode="testValueInputMode(metric)" :disabled="saving" />
              </div>

              <div class="md:col-span-1 flex justify-end">
                <Button
                  variant="ghost" size="icon" :disabled="saving"
                  class="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10" @click="removeMetric(index)"
                >
                  <Trash2 class="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-4">
            <Button variant="ghost" :disabled="saving" @click="resetForm">
              {{ t('common.cancel') }}
            </Button>

            <Button :disabled="saving" @click="saveTest">
              <Loader2 v-if="saving" class="h-4 w-4 mr-2 animate-spin" />
              <Save v-else class="h-4 w-4 mr-2" />
              {{ t('common.save') }}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- LOADER -->
    <div v-if="loading && tests.length === 0" class="flex justify-center py-20">
      <Loader2 class="h-10 w-10 animate-spin text-primary" />
    </div>

    <!-- GRID -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <Card v-for="test in tests" :key="test.id" class="hover:border-primary/50 transition-colors shadow-sm">
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle class="text-lg font-bold">
            {{ test.name }}
          </CardTitle>

          <div class="flex gap-1">
            <Button variant="ghost" size="icon" :disabled="saving" @click="editTest(test)">
              <Pencil class="h-4 w-4" />
            </Button>

            <Button
              variant="ghost" size="icon" class="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10"
              @click="testToDelete = test; isDeleteDialogOpen = true"
            >
              <Trash2 class="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <p class="text-sm text-muted-foreground line-clamp-2 mb-4 h-10">
            {{ test.description }}
          </p>

          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="m in test.metrics" :key="m.id"
              class="px-2 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold uppercase border border-primary/20"
            >
              {{ m.name }} ({{ m.unit }})
            </span>
          </div>
        </CardContent>
      </Card>
    </div>

    <!-- DELETE DIALOG -->
    <ConfirmDialog
      v-model:open="isDeleteDialogOpen"
      :title="t('tests.deleteConfirm')"
      :warning="t('tests.deleteWarning')"
      :loading="loading"
      @confirm="confirmDelete"
    >
      {{ t('tests.deleteQuestion') }}
      <span class="font-bold text-foreground">{{ testToDelete?.name }}</span>?
    </ConfirmDialog>
  </div>
</template>
