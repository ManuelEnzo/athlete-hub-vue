<script setup lang="ts">
import { onMounted, computed, ref } from 'vue'
import type { ApexOptions } from 'apexcharts'
import { useI18n } from 'vue-i18n'
import { BarChart2, User } from 'lucide-vue-next'
import AppChart from '@/components/charts/AppChart.vue'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useTestService } from '~/services/testService'
import AthleteSelect from '@/components/common/AthleteSelect.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAthletesStore } from '~/stores/athletesStore'

const { t } = useI18n()
const { baseOptions } = useChartTheme()

const svc = useTestService()
const { data, loading, error } = svc

// Athlete selection
const athletesStore = useAthletesStore()
const selectedAthleteId = ref<number | null>(null)
const athletes = computed(() => athletesStore.items)
const loadingAthletes = computed(() => athletesStore.loading)
const selectedTestIndex = ref<number | null>(null)

const comparisonsList = computed(() => data.value ?? [])

const selectedTest = computed(() => {
  if (selectedTestIndex.value == null) return null
  return comparisonsList.value[selectedTestIndex.value] ?? null
})

const selectedComparison = computed(() => {
  const st = selectedTest.value
  if (!selectedAthleteId.value || !st) return null
  return st.athleteComparisons.find((a: any) => a.athleteId === selectedAthleteId.value) ?? null
})

import type { AthleteMetricComparisonDto } from '~/types/api'
function getResultFor(metricId: number): AthleteMetricComparisonDto | undefined {
  return selectedComparison.value?.results?.find((r: AthleteMetricComparisonDto) => r.metricId === metricId)
}

onMounted(async () => {
  await athletesStore.initialize().catch(() => {})
  if (athletes.value.length > 0 && selectedAthleteId.value === null) {
    selectedAthleteId.value = athletes.value[0]?.id ?? null
  }
})

import { watch } from 'vue'
watch(selectedAthleteId, async (val) => {
  if (!val) return
  try {
    await svc.fetchForAthlete(val)
    if ((data.value ?? []).length > 0) selectedTestIndex.value = 0
    else selectedTestIndex.value = null
  }
  catch {
    selectedTestIndex.value = null
  }
}, { immediate: true })

const metrics = computed(() => selectedTest.value?.metrics ?? [])

const kpiTestsCount = computed(() => (comparisonsList.value ?? []).length)
const athleteResults = computed(() => selectedComparison.value?.results ?? [])
const positiveCount = computed(() => athleteResults.value.filter(r => r.status === 'Better').length)
const negativeCount = computed(() => athleteResults.value.filter(r => r.status === 'Worse').length)
const hasStandards = computed(() => metrics.value.some(m => (m.standardValue ?? 0) > 0))

const metricAvgSeries = computed(() => {
  const st = selectedTest.value
  if (!st) return []
  const names = (st.metrics ?? []).map((m: any) => m.name)
  const values = names.map((n: string) => {
    const vals: number[] = (st.athleteComparisons ?? []).flatMap((a: any) =>
      (a.results ?? []).filter((r: any) => {
        const metric = st.metrics.find((mm: any) => mm.id === r.metricId)
        return metric && metric.name === n && r.percentOfStandard != null
      }).map((r: any) => Number(r.percentOfStandard))
    )
    if (vals.length === 0) return null
    return Math.round((vals.reduce((s, x) => s + x, 0) / vals.length) * 100) / 100
  })
  return [{ name: t('testComparison.percent'), data: values }]
})

const metricAvgOptions = computed<ApexOptions>(() => ({
  xaxis: {
    categories: metrics.value.map(m => m.isBetterHigher ? m.name : t('testComparison.lowerIsBetter', { name: m.name })),
    labels: { rotate: -35, hideOverlappingLabels: true },
    title: { text: t('testComparison.metric') },
  },
  yaxis: {
    labels: { formatter: (v: number) => `${v}%` },
    title: { text: t('testComparison.percent') },
  },
  tooltip: {
    shared: true,
    intersect: false,
    y: { formatter: (v: number) => (v == null ? '-' : `${v}%`) },
  },
  dataLabels: { enabled: true, offsetY: -18, style: { fontSize: '10px', colors: [baseOptions.value.chart?.foreColor ?? '#666'] }, formatter: (v: number) => (v == null ? '-' : `${v}%`) },
  plotOptions: { bar: { dataLabels: { position: 'top' } } },
  legend: { show: false },
  responsive: [
    { breakpoint: 768, options: { xaxis: { labels: { rotate: -25 } } } },
  ],
}))

function getStatusLabel(status?: string | null) {
  if (!status) return '-'
  return t(`testComparison.statuses.${status}`) ?? status
}

const tableRows = computed(() => {
  return metrics.value.map((m: any) => {
    const r = getResultFor(m.id)
    const delta = r && r.delta != null ? Number(r.delta) : null
    const percent = r && r.percentOfStandard != null ? Math.round(r.percentOfStandard * 10) / 10 + '%' : null
    const status = r?.status ?? null
    const deltaTone = status === 'Better' ? 'success' as const : (status === 'Worse' ? 'danger' as const : 'neutral' as const)
    const pClass = status === 'Better' ? 'text-success-ink' : (status === 'Worse' ? 'text-danger-ink' : 'text-muted-foreground')
    return { metric: m, value: r?.value ?? null, delta, deltaTone, deltaText: delta == null ? null : (delta > 0 ? `+${delta}` : `${delta}`), percent, percentClass: pClass, status }
  })
})
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="BarChart2" :title="t('testComparison.pageTitle')" :description="t('testComparison.pageDescription')">
      <template #actions>
        <AthleteSelect v-model="selectedAthleteId" :athletes="athletes" :loading="loadingAthletes" />
        <Select v-model="selectedTestIndex">
          <SelectTrigger class="h-9 w-full sm:w-64 text-sm border-border/60 font-medium">
            <SelectValue :placeholder="t('testComparison.selectTest')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="(c, idx) in comparisonsList" :key="c.eventId" :value="idx">
              {{ c.testName }} ({{ c.eventId }})
            </SelectItem>
          </SelectContent>
        </Select>
      </template>
    </PageHeader>

    <div class="space-y-6">
      <!-- KPI summary row -->
      <div class="grid grid-cols-3 gap-3">
        <div class="p-4 bg-card border border-border/60 rounded-xl">
          <div class="text-xs text-muted-foreground">{{ t('testComparison.kpi.testsCount') }}</div>
          <div class="text-2xl font-bold mt-1">{{ kpiTestsCount }}</div>
        </div>
        <div class="p-4 bg-card border border-border/60 rounded-xl">
          <div class="text-xs text-muted-foreground">{{ t('testComparison.positive') }}</div>
          <div class="text-2xl font-bold mt-1 text-success-ink">{{ positiveCount }}</div>
        </div>
        <div class="p-4 bg-card border border-border/60 rounded-xl">
          <div class="text-xs text-muted-foreground">{{ t('testComparison.negative') }}</div>
          <div class="text-2xl font-bold mt-1 text-danger-ink">{{ negativeCount }}</div>
        </div>
      </div>

      <div v-if="loading">
        <Skeleton class="h-6 w-3/4 mb-4" />
        <Skeleton class="h-40 w-full" />
      </div>

      <div v-else-if="error">
        <p class="text-danger-ink">{{ error?.message }}</p>
      </div>

      <div v-else-if="data">
        <!-- Selected test info -->
        <div v-if="selectedTest" class="text-sm text-muted-foreground mb-2">
          <span class="font-medium text-foreground">{{ selectedTest.testName }}</span>
          &nbsp;·&nbsp;{{ t('testComparison.eventId') }}: {{ selectedTest.eventId }}
        </div>

        <!-- Grafico delle percentuali -->
        <Card class="mb-6">
          <CardHeader>
            <CardTitle class="text-sm font-semibold">{{ t('testComparison.percent') }}</CardTitle>
          </CardHeader>
          <CardContent>
            <p v-if="selectedTest && !hasStandards" class="py-8 text-center text-sm text-muted-foreground">
              <NuxtLink to="/testmanagement" class="underline underline-offset-4 hover:text-foreground">
                {{ t('testComparison.noStandards') }}
              </NuxtLink>
            </p>
            <AppChart v-else type="bar" :height="220" :options="metricAvgOptions" :series="metricAvgSeries" />
          </CardContent>
        </Card>

        <div class="mb-3 text-xs text-muted-foreground">{{ t('testComparison.metricsCount') }}: {{ metrics.length }}</div>

        <EmptyState v-if="!selectedComparison" :icon="User" :title="t('testComparison.selectAthletePrompt')" />

        <div v-else class="overflow-auto rounded-xl border border-border/60">
          <table class="w-full table-auto border-collapse">
            <thead>
              <tr class="bg-muted/40">
                <th class="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{{ t('testComparison.metric') }}</th>
                <th class="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{{ t('testComparison.value') }}</th>
                <th class="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{{ t('testComparison.delta') }}</th>
                <th class="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{{ t('testComparison.percent') }}</th>
                <th class="px-3 py-2 text-left text-xs font-semibold text-muted-foreground">{{ t('testComparison.status') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in tableRows" :key="row.metric.id" class="border-t border-border/50 hover:bg-muted/30 transition-colors">
                <td class="px-3 py-2.5 align-top">
                  <div class="text-sm font-medium">{{ row.metric.name }}</div>
                  <div class="text-xs text-muted-foreground">{{ row.metric.unit }} · std: {{ row.metric.standardValue ?? '-' }}</div>
                </td>
                <td class="px-3 py-2.5 align-top font-mono text-sm">{{ row.value ?? '-' }}</td>
                <td class="px-3 py-2.5 align-top">
                  <StatusBadge v-if="row.delta != null" :status="row.deltaTone" :label="row.deltaText ?? ''" />
                  <span v-else class="text-muted-foreground">-</span>
                </td>
                <td class="px-3 py-2.5 align-top">
                  <span v-if="row.percent != null" :class="row.percentClass">{{ row.percent }}</span>
                  <span v-else class="text-muted-foreground">-</span>
                </td>
                <td class="px-3 py-2.5 align-top">
                  <span :class="{'text-success-ink font-medium': row.status==='Better', 'text-danger-ink font-medium': row.status==='Worse', 'text-muted-foreground': row.status !== 'Better' && row.status !== 'Worse'}">
                    {{ getStatusLabel(row.status) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div v-else class="py-16 text-center text-sm text-muted-foreground">
        {{ t('testComparison.noData') }}
      </div>
    </div>
  </div>
</template>
