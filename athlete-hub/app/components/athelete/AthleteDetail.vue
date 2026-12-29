<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { IndicatorStatus, InjuriesAnalytics } from '@/types/api'
import { Activity, AlertTriangle, BedDouble, Brain, Info, Scale, TrendingUp, Zap } from 'lucide-vue-next'
import { computed, onMounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppChart from '@/components/charts/AppChart.vue'
import SparklineChart from '@/components/charts/SparklineChart.vue'
import StatusBadge from '@/components/common/StatusBadge.vue'
import LoadBaselineDialog from '@/components/athelete/LoadBaselineDialog.vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { formatInjuryDate, injuryDaysOut, isoDatePart } from '@/lib/injuryDays'
import { addDays, endOfDay, italianToday } from '@/lib/italianDay'
import { athleteApi } from '~/api/business'
import { useMonitoring } from '~/composables/useMonitoring'
import { useAnalyticsService } from '~/services/dataService'
import type { RpeHistoricalEntryDto } from '@/types/api'

const props = defineProps<{ athleteId: number, from?: string, to?: string }>()
const { t } = useI18n()
const { status: chartStatus } = useChartTheme()
const { config, statusClass, statusLabel, reasonText } = useMonitoring()

const analyticsSvc = useAnalyticsService()
const data = computed(() => analyticsSvc.data.value)
const loading = computed(() => analyticsSvc.loading.value)
const selectedMetric = ref<string | null>(null)
const rpeHistory = ref<RpeHistoricalEntryDto[]>([])

enum RiskManagementAction {
  InsufficientData = 0,
  BaselinePhase = 1,
  LoadRising = 2,
  DangerSpike = 3,
  ModerateRisk = 4,
  HighFatigue = 5,
  Optimal = 6,
}

async function fetchAnalytics() {
  if (!props.athleteId) return
  const today = italianToday()
  const dateTo = props.to ?? endOfDay(today)
  const dateFrom = props.from ?? `${addDays(today, -42)}T00:00:00Z`
  await analyticsSvc.fetch(props.athleteId, dateFrom, dateTo).catch(() => {})
  athleteApi.getHistoricalAnalysis(props.athleteId, 0, 10)
    .then(res => { if (res.data.isSuccess) rpeHistory.value = res.data.value?.items ?? [] })
    .catch(() => {})
}

watch(() => props.athleteId, fetchAnalytics)
onMounted(fetchAnalytics)

const emit = defineEmits(['edit', 'add-injury', 'export', 'history', 'message'])
function onEdit() { emit('edit', data.value?.athlete?.id) }
function onAddInjury() { emit('add-injury', data.value?.athlete?.id) }
function onExport() { emit('export', data.value?.athlete?.id) }
function onHistory() { emit('history', data.value?.athlete?.id) }
function onMessage() { emit('message', data.value?.athlete?.id) }

// ─── ACWR ────────────────────────────────────────────────────────────────────
const latestAcwr = computed(() => {
  const current = data.value?.acwr.find(a => a.week === 'Wk Corrente')
  if (!current || current.zone === RiskManagementAction.InsufficientData) return null
  return current
})

// Colore ed etichetta del riquadro ACWR seguono il semaforo Carico calcolato dal backend,
// così il numero e il badge "Carico" della stessa scheda non si contraddicono mai.
const ACWR_TEXT_CLASSES: Record<IndicatorStatus, string> = {
  Green: 'text-success-ink',
  Yellow: 'text-warning-ink',
  Red: 'text-danger-ink',
  Grey: 'text-muted-foreground',
}

const acwrLoadStatus = computed<IndicatorStatus>(() => latestAcwr.value?.loadStatus ?? 'Grey')

function getRiskColor(status?: IndicatorStatus) {
  return ACWR_TEXT_CLASSES[status ?? 'Grey'] ?? ACWR_TEXT_CLASSES.Grey
}

function getRiskLabel(status?: IndicatorStatus) {
  return latestAcwr.value ? statusLabel(status) : t('analytics.acwr_insufficient_data')
}

const acwrAlertVisible = computed(() => acwrLoadStatus.value === 'Red')

const acwrBorderClass = computed(() => {
  switch (acwrLoadStatus.value) {
    case 'Red': return 'border-l-4 border-l-danger'
    case 'Yellow': return 'border-l-4 border-l-warning'
    case 'Green': return 'border-l-4 border-l-success'
    default: return ''
  }
})

// ─── CURRENT STATE ────────────────────────────────────────────────────────────
const currentState = computed(() => data.value?.currentState ?? null)

// ─── AVANZAMENTO DATI ─────────────────────────────────────────────────────────
// Quanto manca perché ACWR e baseline del sonno siano calcolati: l'attesa diventa un avanzamento.
const showBaselineDialog = ref(false)

function progressOf(have?: number, need?: number) {
  const required = Math.max(need ?? 0, 0)
  if (!required) return null
  const current = Math.min(Math.max(have ?? 0, 0), required)
  return { current, required, remaining: required - current, pct: Math.round(current / required * 100) }
}

const loadProgress = computed(() => progressOf(currentState.value?.loadHistoryDays, currentState.value?.loadHistoryRequired ?? config.value?.minHistoryDays))
const sleepProgress = computed(() => progressOf(currentState.value?.sleepBaselineNights, currentState.value?.sleepBaselineRequired ?? config.value?.sleepBaselineMinLogs))
const loadEstimated = computed(() => !!currentState.value?.loadEstimated)

// ─── PREDICTIONS ─────────────────────────────────────────────────────────────
const predicted = computed(() => data.value?.predicted ?? [])

const predictedChartSeries = computed(() => [
  { name: t('analytics.readiness'), data: predicted.value.map(p => +(p.readinessScore.toFixed(1))) },
])

const predictedChartOptions = computed<ApexOptions>(() => ({
  markers: { size: 4, strokeWidth: 0, hover: { size: 6 } },
  xaxis: {
    categories: predicted.value.map(p => {
      const d = new Date(p.date)
      return `${d.getDate()}/${d.getMonth() + 1}`
    }),
  },
  yaxis: { min: 0, max: 100, labels: { formatter: (v: number) => `${v.toFixed(0)}%` } },
  legend: { show: false },
  tooltip: { shared: true, y: { formatter: (v: number) => `${v?.toFixed(1)}%` } },
}))

// ─── ACWR CHARTS ─────────────────────────────────────────────────────────────
const acwrSeries = computed(() => [{ name: t('analytics.acwr'), data: data.value?.acwr.map(a => a.acwr) ?? [] }])

const acwrChartOptions = computed<ApexOptions>(() => ({
  fill: { type: 'gradient', gradient: { shadeIntensity: 0, opacityFrom: 0.35, opacityTo: 0.02 } },
  xaxis: {
    categories: data.value?.acwr.map(a => a.week) ?? [],
  },
  yaxis: { min: 0, max: 2, labels: { formatter: (v: number) => v.toFixed(1) } },
  annotations: {
    yaxis: config.value
      ? [
          { y: config.value.acwrLow, y2: config.value.acwrHigh, fillColor: chartStatus.value.success, opacity: 0.08, borderColor: 'transparent', label: { text: t('monitoring.status.Green'), borderWidth: 0, style: { fontSize: '10px', color: chartStatus.value.success, background: 'transparent' } } },
          { y: config.value.acwrHigh, y2: config.value.acwrDanger, fillColor: chartStatus.value.warning, opacity: 0.1, borderColor: 'transparent' },
          { y: config.value.acwrDanger, y2: 2, fillColor: chartStatus.value.danger, opacity: 0.1, borderColor: 'transparent' },
        ]
      : [],
  },
  legend: { show: false },
  tooltip: { y: { formatter: (v: number) => v.toFixed(2) } },
}))

const acwrSparkData = computed(() => data.value?.acwr.map(a => a.acwr) ?? [])

// ─── READINESS ───────────────────────────────────────────────────────────────
const readinessPercent = computed(() => Math.max(0, Math.min(100, Math.round(data.value?.athlete?.readinessScore ?? 0))))

const readinessZone = computed(() => {
  const v = readinessPercent.value
  if (v >= 80) return { label: t('analytics.readiness_peak'), tone: 'success' as const }
  if (v >= 60) return { label: t('analytics.readiness_good'), tone: 'info' as const }
  if (v >= 40) return { label: t('analytics.readiness_moderate'), tone: 'warning' as const }
  return { label: t('analytics.readiness_low'), tone: 'danger' as const }
})

// ─── PERFORMANCE ─────────────────────────────────────────────────────────────
const availableMetrics = computed(() => {
  const set = new Set<string>()
  data.value?.performance.history.forEach(h => h.metrics.forEach(m => set.add(m.metricName)))
  return Array.from(set)
})

watch(availableMetrics, (m) => {
  if (!selectedMetric.value && m.length > 0) selectedMetric.value = m[0] ?? null
})

const metricChartSeries = computed(() => {
  if (!selectedMetric.value) return []
  return [{
    name: selectedMetric.value,
    data: (data.value?.performance.history ?? []).map((h) => {
      const m = h.metrics.find(m => m.metricName === selectedMetric.value)
      return m ? m.value : null
    }),
  }]
})

const metricChartOptions = computed<ApexOptions>(() => ({
  markers: { size: 4, strokeWidth: 0, hover: { size: 6 } },
  xaxis: {
    categories: (data.value?.performance.history ?? []).map(h => new Date(h.date).toLocaleDateString()),
  },
  legend: { show: false },
}))

const lastTestsWithTrend = computed(() => {
  const tests = data.value?.performance.lastTests ?? []
  const history = [...(data.value?.performance.history ?? [])].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return tests.map((m) => {
    const entries = history.map(h => h.metrics.find(hm => hm.metricName === m.metricName)).filter((e): e is typeof m => e != null)
    const prev = entries[1]
    const change = prev != null ? m.value - prev.value : null
    const pct = prev && prev.value !== 0 ? Math.round((change! / prev.value) * 100) : null
    return { ...m, pct }
  })
})

// ─── INJURIES ─────────────────────────────────────────────────────────────────
const injuries = computed<InjuriesAnalytics[]>(() => data.value?.injuries ?? [])
const totalInjuries = computed(() => injuries.value.length)
const activeInjuries = computed(() => injuries.value.filter(i => i.status.toLowerCase() === 'active'))

function getInjuryBadgeClass(status: string) {
  switch ((status || '').toLowerCase()) {
    case 'active': return 'bg-danger/10 text-danger-ink'
    case 'rehabilitation':
    case 'rehab': return 'bg-warning/10 text-warning-ink'
    case 'returned': return 'bg-success/10 text-success-ink'
    default: return 'bg-muted text-muted-foreground'
  }
}

function translateInjuryStatus(status: string) {
  const s = (status || '').toLowerCase()
  switch (s) {
    case 'active': return t('injuries.statuses.active')
    case 'rehabilitation':
    case 'rehab': return t('injuries.statuses.rehab')
    case 'returned': return t('injuries.statuses.returned')
    default: return status || t('injuries.fallback.notAvailable')
  }
}

const injuryTimeline = computed(() => {
  const today = new Date(`${italianToday()}T00:00:00Z`)
  const rangeMs = 90 * 24 * 60 * 60 * 1000
  const rangeStart = new Date(today.getTime() - rangeMs)
  return injuries.value.map((i) => {
    const start = new Date(`${isoDatePart(i.date)}T00:00:00Z`)
    const isActive = i.status.toLowerCase() === 'active'
    const isRehab = i.status.toLowerCase().includes('rehab')
    // Attivo o in riabilitazione: ancora fuori, la barra arriva a oggi
    const end = (isActive || isRehab) ? today : new Date(start.getTime() + Math.max(1, i.daysOut ?? 1) * 86400000)
    const leftPct = Math.max(0, (start.getTime() - rangeStart.getTime()) / rangeMs * 100)
    const rawRight = (end.getTime() - rangeStart.getTime()) / rangeMs * 100
    const rightPct = Math.min(100, rawRight)
    return { ...i, leftPct, widthPct: Math.max(2, rightPct - leftPct), rightPct, isActive, isRehab }
  }).filter(i => i.rightPct > 0).slice(0, 8)
})

// ─── ATHLETE INFO ─────────────────────────────────────────────────────────────
const athleteName = computed(() => data.value?.athlete?.name ?? '')
const athletePosition = computed(() => data.value?.athlete?.position ?? '')
const athleteInitials = computed(() => athleteName.value.trim().split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase())

// ─── RPE SESSIONS ─────────────────────────────────────────────────────────────
const rpeLoadSessions = computed(() =>
  rpeHistory.value
    .filter(s => s.targetRpe != null && s.targetRpe > 0)
    .slice(0, 7)
    .map((s) => {
      const target = s.targetRpe!
      const actual = s.rpe
      const pct = Math.round(((actual - target) / target) * 100)
      return {
        name: s.nomeSessione || s.sessionType,
        date: new Date(s.sessionDate).toLocaleDateString(),
        actual,
        target,
        pct,
        status: pct > 20 ? 'over-high' : pct > 5 ? 'over' : pct < -20 ? 'under' : 'ok' as string,
      }
    }),
)
</script>

<template>
  <TooltipProvider :delay-duration="300">
  <div class="w-full flex flex-col gap-8">
    <!-- SKELETON -->
    <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-4 gap-4" role="status" aria-live="polite">
      <Skeleton v-for="i in 8" :key="i" class="h-28 w-full rounded-xl" />
    </div>

    <template v-else-if="data && data.athlete">

      <!-- ═══ HEADER ══════════════════════════════════════════════════════════ -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-5">
        <div class="flex items-center gap-4">
          <div class="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-black text-lg shrink-0">
            {{ athleteInitials }}
          </div>
          <div>
            <h2 class="text-xl font-black tracking-tight">{{ athleteName }}</h2>
            <p class="text-sm text-muted-foreground font-medium">{{ athletePosition }}</p>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-sm text-muted-foreground hidden sm:block">
            {{ t('analytics.readiness_title') }}:
            <span class="font-semibold ml-1">{{ readinessPercent }}%</span>
          </span>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <button class="inline-flex items-center px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm font-semibold hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary/40">
                {{ t('common.actions') }}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-48">
              <DropdownMenuItem @click="onEdit">{{ t('common.edit') }}</DropdownMenuItem>
              <DropdownMenuItem @click="onAddInjury">{{ t('analytics.add_injury') }}</DropdownMenuItem>
              <DropdownMenuItem @click="onHistory">{{ t('analytics.view_history') }}</DropdownMenuItem>
              <DropdownMenuItem @click="onExport">{{ t('common.export') }}</DropdownMenuItem>
              <DropdownMenuItem @click="onMessage">{{ t('common.message') }}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <!-- ACWR ALERT -->
      <div v-if="acwrAlertVisible" class="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3" role="alert">
        <Zap class="h-5 w-5 text-danger-ink shrink-0 mt-0.5" />
        <div>
          <p class="text-sm font-bold text-danger-ink">{{ t('analytics.acwr_alert_title') }}</p>
          <p class="text-xs text-danger-ink mt-0.5">{{ getRiskLabel(acwrLoadStatus) }} — {{ t('analytics.acwr_alert_desc') }}</p>
        </div>
      </div>

      <!-- ═══ 1. OVERVIEW ══════════════════════════════════════════════════════ -->
      <section>
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.section_overview') }}</h3>
          <span class="section-rule" />
        </div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">

          <Card>
            <CardContent class="kpi-cell">
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-col gap-1 min-w-0">
                  <Tooltip>
                    <TooltipTrigger as-child>
                      <span class="kpi-label kpi-label--tip">
                        {{ t('analytics.readiness_title') }}
                        <Info class="h-3 w-3 opacity-40 shrink-0" />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" class="max-w-[260px] text-xs leading-relaxed">
                      {{ t('analytics.readiness_title_tooltip') }}
                    </TooltipContent>
                  </Tooltip>
                  <span class="kpi-value">{{ readinessPercent }}<span class="kpi-unit">%</span></span>
                  <StatusBadge class="w-fit" :status="readinessZone.tone" :label="readinessZone.label" />
                </div>
                <div class="kpi-icon bg-primary/10 text-primary"><Activity class="h-5 w-5" /></div>
              </div>
            </CardContent>
          </Card>

          <Card :class="acwrBorderClass">
            <CardContent class="kpi-cell">
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-col gap-1 min-w-0">
                  <Tooltip>
                    <TooltipTrigger as-child>
                      <span class="kpi-label kpi-label--tip">
                        {{ t('analytics.current_acwr') }}
                        <Info class="h-3 w-3 opacity-40 shrink-0" />
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="top" class="max-w-[260px] text-xs leading-relaxed">
                      {{ t('analytics.current_acwr_tooltip') }}
                    </TooltipContent>
                  </Tooltip>
                  <span v-if="latestAcwr" class="kpi-value flex items-baseline gap-2" :class="getRiskColor(acwrLoadStatus)">
                    {{ latestAcwr.acwr.toFixed(2) }}
                    <span v-if="loadEstimated" class="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{{ t('loadBaseline.estimatedBadge') }}</span>
                  </span>
                  <span v-else-if="loadProgress && loadProgress.current === 0" class="text-sm font-semibold text-foreground">
                    {{ t('loadBaseline.noHistory') }}
                  </span>
                  <span v-else-if="loadProgress && loadProgress.remaining > 0" class="text-sm font-semibold text-foreground">
                    {{ t('loadBaseline.availableIn', { days: loadProgress.remaining }, loadProgress.remaining) }}
                  </span>
                  <span v-else class="text-sm text-muted-foreground">{{ t('analytics.acwr_insufficient_data') }}</span>
                  <span class="text-[11px] text-muted-foreground">
                    <template v-if="!latestAcwr && loadProgress">{{ t('loadBaseline.historyProgress', { current: loadProgress.current, required: loadProgress.required }) }}</template>
                    <template v-else-if="loadEstimated">{{ t('loadBaseline.estimatedHint') }}</template>
                    <template v-else>{{ getRiskLabel(acwrLoadStatus) }}</template>
                  </span>
                  <button
                    v-if="!latestAcwr || loadEstimated"
                    type="button"
                    class="w-fit text-[11px] font-semibold text-primary hover:underline"
                    @click="showBaselineDialog = true"
                  >
                    {{ loadEstimated ? t('loadBaseline.edit') : t('loadBaseline.add') }}
                  </button>
                </div>
                <div class="kpi-icon" :class="acwrAlertVisible ? 'bg-danger/10 text-danger-ink' : 'bg-primary/10 text-primary'">
                  <Zap class="h-5 w-5" />
                </div>
              </div>
              <div class="mt-3 h-1.5 bg-muted rounded-full overflow-hidden">
                <div v-if="latestAcwr" class="h-full rounded-full bg-gradient-to-r from-success via-warning to-danger" :style="{ width: `${Math.min(100, latestAcwr.acwr / 2 * 100)}%` }" />
                <div v-else class="h-full rounded-full bg-primary/60 transition-all" :style="{ width: `${loadProgress?.pct ?? 0}%` }" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent class="kpi-cell">
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-col gap-1 min-w-0">
                  <span class="kpi-label">{{ t('monitoring.indicators.overall') }}</span>
                  <span class="inline-flex w-fit items-center px-2 py-0.5 rounded-full text-xs font-semibold" :class="statusClass(currentState?.overallStatus)">
                    {{ statusLabel(currentState?.overallStatus) }}
                  </span>
                </div>
                <div class="kpi-icon bg-success/10 text-success-ink"><Brain class="h-5 w-5" /></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent class="kpi-cell">
              <div class="flex items-start justify-between gap-2">
                <div class="flex flex-col gap-1 min-w-0">
                  <span class="kpi-label">{{ t('monitoring.indicators.load') }}</span>
                  <span class="inline-flex w-fit items-center px-2 py-0.5 rounded-full text-xs font-semibold" :class="statusClass(currentState?.loadStatus)">
                    {{ statusLabel(currentState?.loadStatus) }}
                  </span>
                </div>
                <div class="kpi-icon bg-warning/10 text-warning-ink"><AlertTriangle class="h-5 w-5" /></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <!-- ═══ 2. LOAD ══════════════════════════════════════════════════════════ -->
      <section>
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.section_load') }}</h3>
          <span class="section-rule" />
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card class="lg:col-span-2">
            <CardHeader class="pb-2">
              <CardTitle class="flex items-center gap-2 text-base font-bold">
                <TrendingUp class="h-4 w-4 text-primary" />
                {{ t('analytics.workload_trend') }}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <AppChart type="area" :height="230" :options="acwrChartOptions" :series="acwrSeries" />
            </CardContent>
          </Card>

          <div class="flex flex-col gap-4">
            <Card>
              <CardContent class="pt-5 pb-4 px-5">
                <Tooltip>
                  <TooltipTrigger as-child>
                    <p class="kpi-label kpi-label--tip mb-1">
                      {{ t('analytics.acute_load') }}
                      <Info class="h-3 w-3 opacity-40 shrink-0" />
                    </p>
                  </TooltipTrigger>
                  <TooltipContent side="top" class="max-w-[260px] text-xs leading-relaxed">
                    {{ t('analytics.acuteload_title_tooltip') }}
                  </TooltipContent>
                </Tooltip>
                <p class="text-2xl font-black">{{ currentState?.acuteLoad != null ? Math.round(currentState.acuteLoad) : (latestAcwr?.acute ?? '—') }}</p>
                <p class="text-[11px] text-muted-foreground mt-0.5">{{ t('analytics.last_7_days') }}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent class="pt-5 pb-4 px-5">
                <Tooltip>
                  <TooltipTrigger as-child>
                    <p class="kpi-label kpi-label--tip mb-1">
                      {{ t('analytics.chronic_load') }}
                      <Info class="h-3 w-3 opacity-40 shrink-0" />
                    </p>
                  </TooltipTrigger>
                  <TooltipContent side="top" class="max-w-[260px] text-xs leading-relaxed">
                    {{ t('analytics.chronicload_title_tooltip') }}
                  </TooltipContent>
                </Tooltip>
                <p class="text-2xl font-black">{{ currentState?.chronicLoad != null ? Math.round(currentState.chronicLoad) : (latestAcwr?.chronic ?? '—') }}</p>
                <p class="text-[11px] text-muted-foreground mt-0.5">{{ t('analytics.last_28_days') }}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent class="pt-4 pb-3 px-5">
                <Tooltip>
                  <TooltipTrigger as-child>
                    <p class="kpi-label kpi-label--tip mb-2">
                      {{ t('analytics.acwr_trend') }}
                      <Info class="h-3 w-3 opacity-40 shrink-0" />
                    </p>
                  </TooltipTrigger>
                  <TooltipContent side="top" class="max-w-[260px] text-xs leading-relaxed">
                    {{ t('analytics.acwr_trend_tooltip') }}
                  </TooltipContent>
                </Tooltip>
                <SparklineChart :data="acwrSparkData" :height="56" />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <!-- ═══ 3. RECOVERY / SLEEP ══════════════════════════════════════════════ -->
      <section v-if="currentState">
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.section_recovery') }}</h3>
          <span class="section-rule" />
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

          <!-- Sleep Factor -->
          <!-- Stato sonno (semaforo calcolato dal backend) -->
          <Card>
            <CardContent class="pt-6 pb-5 px-6">
              <div class="flex items-center gap-2 mb-4">
                <BedDouble class="h-4 w-4 text-primary" />
                <p class="kpi-label">{{ t('monitoring.indicators.sleep') }}</p>
              </div>
              <div class="flex flex-col items-center gap-2 py-2">
                <span class="text-sm font-bold px-3 py-1 rounded-full" :class="statusClass(currentState.sleepStatus)">
                  {{ statusLabel(currentState.sleepStatus) }}
                </span>
              </div>
              <div v-if="sleepProgress && sleepProgress.remaining > 0" class="mt-3 flex flex-col gap-1.5">
                <div class="flex justify-between text-[11px] text-muted-foreground">
                  <span>{{ t('loadBaseline.sleepBaseline') }}</span>
                  <span class="font-mono">{{ sleepProgress.current }}/{{ sleepProgress.required }}</span>
                </div>
                <div class="h-1.5 bg-muted rounded-full overflow-hidden">
                  <div class="h-full rounded-full bg-primary/60 transition-all" :style="{ width: `${sleepProgress.pct}%` }" />
                </div>
                <p class="text-[11px] text-muted-foreground">{{ t('loadBaseline.sleepBaselineHint', { nights: sleepProgress.remaining }, sleepProgress.remaining) }}</p>
              </div>
            </CardContent>
          </Card>

          <!-- Readiness, stati e motivazioni -->
          <Card>
            <CardContent class="pt-6 pb-5 px-6 flex flex-col gap-5">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <Tooltip>
                    <TooltipTrigger as-child>
                      <p class="kpi-label kpi-label--tip">
                        {{ t('analytics.readiness_title') }}
                        <Info class="h-3 w-3 opacity-40 shrink-0" />
                        <span class="text-[10px] opacity-50 normal-case font-normal">({{ t('analytics.computed') }})</span>
                      </p>
                    </TooltipTrigger>
                    <TooltipContent side="top" class="max-w-[260px] text-xs leading-relaxed">
                      {{ t('analytics.readiness_score_tooltip') }}
                    </TooltipContent>
                  </Tooltip>
                  <span class="text-sm font-black">{{ currentState.readinessScore.toFixed(1) }}%</span>
                </div>
                <div class="h-2.5 bg-muted rounded-full overflow-hidden">
                  <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${currentState.readinessScore}%` }" />
                </div>
              </div>
              <div class="flex flex-wrap gap-2">
                <span
                  v-for="st in [{ k: 'overall', v: currentState.overallStatus }, { k: 'load', v: currentState.loadStatus }, { k: 'sleep', v: currentState.sleepStatus }, { k: 'injury', v: currentState.injuryStatus }]"
                  :key="st.k"
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
                  :class="statusClass(st.v)"
                >
                  {{ t(`monitoring.indicators.${st.k}`) }}: {{ statusLabel(st.v) }}
                </span>
              </div>
              <ul v-if="currentState.reasons?.length" class="list-disc pl-5 text-xs text-muted-foreground space-y-0.5">
                <li v-for="r in currentState.reasons" :key="`${r.indicator}-${r.code}`">{{ reasonText(r) }}</li>
              </ul>
            </CardContent>
          </Card>

          <!-- Anthropometrics -->
          <Card>
            <CardContent class="pt-6 pb-5 px-6">
              <div class="flex items-center gap-2 mb-4">
                <Scale class="h-4 w-4 text-primary" />
                <p class="kpi-label">{{ t('analytics.metrics_summary') }}</p>
              </div>
              <div class="space-y-3">
                <div class="flex justify-between items-center py-2 border-b">
                  <span class="text-sm text-muted-foreground">{{ t('analytics.weight') }}</span>
                  <span class="font-bold">{{ data.athlete.antropometrics.weight }} {{ t('common.kg') }}</span>
                </div>
                <div class="flex justify-between items-center py-2 border-b">
                  <span class="text-sm text-muted-foreground">{{ t('analytics.height') }}</span>
                  <span class="font-bold">{{ data.athlete.antropometrics.height }} {{ t('common.cm') }}</span>
                </div>
                <div class="flex justify-between items-center py-2">
                  <span class="text-sm text-muted-foreground">{{ t('analytics.bmi') }}</span>
                  <span class="font-bold">{{ data.athlete.antropometrics.bmi }}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <!-- ═══ 4. PERFORMANCE ════════════════════════════════════════════════════ -->
      <section>
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.section_performance') }}</h3>
          <span class="section-rule" />
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card class="lg:col-span-2">
            <CardHeader class="flex justify-between items-start gap-2">
              <CardTitle class="flex items-center gap-2 text-base font-bold">
                <Activity class="h-4 w-4 text-primary" />
                {{ t('analytics.performance_history') }}
              </CardTitle>
              <select v-model="selectedMetric" class="text-xs border border-border rounded-md px-2 py-1 bg-background focus:ring-2 focus:ring-primary/30 max-w-[180px]">
                <option v-for="metric in availableMetrics" :key="metric" :value="metric">{{ metric }}</option>
              </select>
            </CardHeader>
            <CardContent>
              <AppChart type="line" :height="230" :options="metricChartOptions" :series="metricChartSeries" :empty-title="t('analytics.no_history')" empty-description="" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="pb-2">
              <CardTitle class="text-base font-bold">{{ t('analytics.last_tests') }}</CardTitle>
              <p v-if="data.performance?.lastTestDate" class="text-[11px] text-muted-foreground">
                {{ new Date(data.performance.lastTestDate).toLocaleDateString() }}
              </p>
            </CardHeader>
            <CardContent class="px-5 pb-4">
              <div v-if="lastTestsWithTrend.length" class="divide-y">
                <div v-for="m in lastTestsWithTrend" :key="m.metricName" class="flex items-center justify-between py-3 gap-2">
                  <span class="text-xs text-muted-foreground truncate flex-1 min-w-0">{{ m.metricName }}</span>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="text-sm font-bold tabular-nums">{{ m.value }}<span class="text-xs font-normal text-muted-foreground ml-0.5">{{ m.unit }}</span></span>
                    <span v-if="m.pct !== null" class="text-[11px] font-semibold px-1.5 py-0.5 rounded" :class="m.pct > 0 ? 'bg-success/10 text-success-ink' : m.pct < 0 ? 'bg-danger/10 text-danger-ink' : 'bg-muted text-muted-foreground'">
                      {{ m.pct > 0 ? '+' : '' }}{{ m.pct }}%
                    </span>
                  </div>
                </div>
              </div>
              <p v-else class="py-8 text-center text-sm text-muted-foreground">{{ t('analytics.no_data_available') }}</p>
            </CardContent>
          </Card>
        </div>
      </section>

      <!-- ═══ 5. PREDICTIONS ════════════════════════════════════════════════════ -->
      <section v-if="predicted.length">
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.section_predictions') }}</h3>
          <span class="section-rule" />
        </div>
        <Card>
          <CardHeader class="pb-2">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <CardTitle class="text-base font-bold">{{ t('analytics.predicted_title') }}</CardTitle>
                <p class="text-[11px] text-muted-foreground mt-0.5">{{ t('analytics.predicted_subtitle') }}</p>
              </div>
              <div class="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                <span class="flex items-center gap-1.5"><span class="inline-block w-5 h-0.5 bg-chart-1 rounded-full" />{{ t('analytics.readiness') }}</span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <AppChart type="line" :height="220" :options="predictedChartOptions" :series="predictedChartSeries" />
          </CardContent>
        </Card>
      </section>

      <!-- ═══ 6. INJURIES ═══════════════════════════════════════════════════════ -->
      <section v-if="totalInjuries > 0">
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.section_injuries') }}</h3>
          <span class="section-rule" />
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader class="pb-2">
              <CardTitle class="text-base font-bold">{{ t('analytics.injury_breakdown') }}</CardTitle>
            </CardHeader>
            <CardContent class="px-5 pb-4">
              <div v-if="injuryTimeline.length">
                <div class="flex flex-wrap items-center gap-3 mb-3 text-[11px]">
                  <span class="flex items-center gap-1.5"><span class="inline-block w-2 h-2 rounded-full bg-danger" />{{ activeInjuries.length }} {{ t('injuries.statuses.active') }}</span>
                  <span class="flex items-center gap-1.5"><span class="inline-block w-2 h-2 rounded-full bg-warning" />{{ injuryTimeline.filter(i => i.isRehab).length }} {{ t('injuries.statuses.rehab') }}</span>
                  <span class="ml-auto text-muted-foreground">{{ t('analytics.last_90_days') }}</span>
                </div>
                <div class="space-y-3">
                  <div v-for="inj in injuryTimeline" :key="inj.date + inj.injury">
                    <div class="flex items-center justify-between mb-1">
                      <span class="text-xs font-medium truncate max-w-[55%]">{{ inj.injury }}</span>
                      <span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0" :class="inj.isActive ? 'bg-danger/10 text-danger-ink' : inj.isRehab ? 'bg-warning/10 text-warning-ink' : 'bg-success/10 text-success-ink'">
                        {{ translateInjuryStatus(inj.status) }}
                      </span>
                    </div>
                    <div class="relative h-2 bg-muted rounded-full overflow-hidden">
                      <div class="absolute top-0 h-full rounded-full" :class="inj.isActive ? 'bg-danger' : inj.isRehab ? 'bg-warning' : 'bg-success'" :style="{ left: `${inj.leftPct}%`, width: `${inj.widthPct}%` }" />
                    </div>
                  </div>
                </div>
                <div class="flex justify-between text-[10px] text-muted-foreground mt-2 pt-1 border-t">
                  <span>-90{{ t('common.days_short') }}</span>
                  <span>{{ formatInjuryDate(italianToday()) }}</span>
                </div>
              </div>
              <div v-else class="flex flex-col items-center justify-center py-8 text-center">
                <div class="w-10 h-10 rounded-full bg-success/10 flex items-center justify-center mb-2">
                  <span class="text-success-ink font-bold">✓</span>
                </div>
                <p class="text-sm font-semibold text-success-ink">{{ t('analytics.all_clear') }}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="pb-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <CardTitle class="flex items-center gap-2 text-base font-bold">
                  <Zap class="h-4 w-4 text-danger-ink" />
                  {{ t('analytics.injuries_status') }}
                </CardTitle>
                <div class="flex gap-2 text-[11px]">
                  <span class="bg-muted px-2 py-0.5 rounded-full font-bold">{{ t('analytics.total_injuries') }}: {{ totalInjuries }}</span>
                  <span v-if="activeInjuries.length" class="bg-danger/10 text-danger-ink px-2 py-0.5 rounded-full font-bold">{{ t('analytics.active_injuries') }}: {{ activeInjuries.length }}</span>
                </div>
              </div>
            </CardHeader>
            <CardContent class="px-5 pb-4">
              <ul class="space-y-2 max-h-64 overflow-y-auto">
                <li v-for="injury in injuries" :key="injury.date + injury.injury" class="flex justify-between items-center p-2.5 rounded-lg border hover:bg-muted/40 transition-colors">
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-medium truncate">{{ injury.injury }}</p>
                    <p class="text-[11px] text-muted-foreground">{{ formatInjuryDate(injury.date) }}</p>
                  </div>
                  <span class="ml-3 shrink-0 px-2.5 py-1 rounded-full text-[11px] font-semibold" :class="getInjuryBadgeClass(injury.status)">
                    {{ translateInjuryStatus(injury.status) }} · {{ injuryDaysOut(injury, injury.status.toLowerCase() === 'returned') }}{{ t('common.days_short') }}
                  </span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </section>

      <!-- ═══ 7. RPE LOAD ════════════════════════════════════════════════════════ -->
      <section v-if="rpeLoadSessions.length">
        <div class="section-heading">
          <span class="section-accent" />
          <h3 class="section-title">{{ t('analytics.rpe_load_title') }}</h3>
          <span class="section-rule" />
        </div>
        <div class="bg-card rounded-2xl border shadow-sm p-5">
          <p class="text-xs text-muted-foreground mb-4">{{ t('analytics.rpe_load_subtitle') }}</p>
          <div class="space-y-3">
            <div v-for="s in rpeLoadSessions" :key="s.date + s.name" class="rounded-xl border bg-background p-3">
              <div class="flex items-center justify-between mb-2.5">
                <div class="min-w-0">
                  <p class="text-sm font-semibold truncate">{{ s.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ s.date }}</p>
                </div>
                <span class="ml-3 shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full" :class="{ 'bg-danger/10 text-danger-ink': s.status === 'over-high', 'bg-warning/10 text-warning-ink': s.status === 'over', 'bg-info/10 text-info-ink': s.status === 'under', 'bg-success/10 text-success-ink': s.status === 'ok' }">
                  <template v-if="s.status === 'ok'">{{ t('analytics.rpe_ok') }}</template>
                  <template v-else-if="s.status === 'under'">{{ s.pct }}% {{ t('analytics.rpe_under_target') }}</template>
                  <template v-else>+{{ s.pct }}% {{ t('analytics.rpe_over_target') }}</template>
                </span>
              </div>
              <div class="space-y-1.5">
                <div class="flex items-center gap-2">
                  <span class="text-[11px] text-muted-foreground w-16 shrink-0 text-right">{{ t('analytics.rpe_actual') }}</span>
                  <div class="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                    <div class="h-full rounded-full transition-all duration-500" :class="{ 'bg-danger': s.status === 'over-high', 'bg-warning': s.status === 'over', 'bg-info': s.status === 'under', 'bg-success': s.status === 'ok' }" :style="{ width: `${(s.actual / 10) * 100}%` }" />
                  </div>
                  <span class="text-xs font-bold w-8 shrink-0 tabular-nums">{{ s.actual.toFixed(1) }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-[11px] text-muted-foreground w-16 shrink-0 text-right">{{ t('analytics.rpe_target') }}</span>
                  <div class="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                    <div class="h-full rounded-full bg-muted-foreground/40 transition-all duration-500" :style="{ width: `${(s.target / 10) * 100}%` }" />
                  </div>
                  <span class="text-xs text-muted-foreground w-8 shrink-0 tabular-nums">{{ s.target.toFixed(1) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

    </template>

    <div v-else class="text-center py-16 text-muted-foreground">
      {{ t('analytics.no_data_available') }}
    </div>

    <LoadBaselineDialog v-model:open="showBaselineDialog" :athlete-id="athleteId" @saved="fetchAnalytics" />
  </div>
  </TooltipProvider>
</template>

<style scoped>
.section-heading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}
.section-accent {
  display: block;
  height: 1.25rem;
  width: 0.25rem;
  border-radius: 9999px;
  background-color: hsl(var(--primary));
  flex-shrink: 0;
}
.section-title {
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: -0.015em;
  color: hsl(var(--foreground));
  flex-shrink: 0;
}
.section-rule {
  flex: 1 1 0%;
  display: block;
  height: 1px;
  background-color: hsl(var(--border));
}
.kpi-cell {
  padding: 1.25rem 1.25rem 1rem;
}
.kpi-label {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: hsl(var(--muted-foreground));
}
.kpi-value {
  font-size: 1.875rem;
  font-weight: 900;
  line-height: 1.25;
}
.kpi-unit {
  font-size: 1rem;
  font-weight: 600;
  color: hsl(var(--muted-foreground));
  margin-left: 0.125rem;
}
.kpi-badge {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.125rem 0.5rem;
  border-radius: 9999px;
}
.kpi-icon {
  padding: 0.5rem;
  border-radius: 0.75rem;
  flex-shrink: 0;
}
.kpi-label--tip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  cursor: default;
}
</style>
