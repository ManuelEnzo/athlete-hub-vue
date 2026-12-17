<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { Pagination, RpeHistoricalEntryDto, RpeLastSessionOverviewDto, StaffPendingEvent } from '../../types/api'
import { Activity, ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, History, Pencil, TrendingUp, User2, X } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'

import { useI18n } from 'vue-i18n'
import notifications from '@/lib/notificationService'
// API
import { athleteApi } from '../../api/business'

import AppChart from '../charts/AppChart.vue'
import EmptyState from '../common/EmptyState.vue'
import PageHeader from '../common/PageHeader.vue'
import StaffRpeEntryDialog from '../rpe/StaffRpeEntryDialog.vue'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
// UI
import { Card, CardContent } from '../ui/card'
import { Input } from '../ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'

const { t } = useI18n()
const { status: chartStatus, neutral } = useChartTheme()

// --------------------
// STATE
// --------------------
const athletesOverview = ref<RpeLastSessionOverviewDto[]>([])
const historicalPagination = ref<Pagination<RpeHistoricalEntryDto> | null>(null)
const loading = ref(false)
const loadingHistory = ref(false)

const focusedAthleteId = ref<number | null>(null)
const selectedAthleteFilter = ref<string>('__all__')
// Pagination
const _pageIndex = ref(0)
const pageSize = 10
const _hasMoreHistory = ref(true)

// --------------------
// API CALLS
// --------------------
async function fetchOverview() {
  loading.value = true
  try {
    const res = await athleteApi.getLastSessionInfo()
    const data = res.data.value
    athletesOverview.value = Array.isArray(data) ? data : data ? [data] : []
  }
  catch {
    notifications.error(t('rpe.errors.loadOverview'))
  }
  finally {
    loading.value = false
  }
}

async function fetchHistory(athleteId: number, page = 1) {
  loadingHistory.value = true

  try {
    const res = await athleteApi.getHistoricalAnalysis(athleteId, page, pageSize)
    if (res.data.isSuccess) {
      historicalPagination.value = res.data.value
    }
  }
  catch {
    notifications.error(t('rpe.errors.loadHistory'))
  }
  finally {
    loadingHistory.value = false
  }
}

// --------------------
// RPE DA INSERIRE (atleti in modalità Staff)
// --------------------
const staffPending = ref<StaffPendingEvent[]>([])
const staffDialogOpen = ref(false)
const staffDialogEventId = ref<number | null>(null)

async function fetchStaffPending() {
  try {
    const res = await athleteApi.getStaffPendingEvents()
    staffPending.value = res.data.value ?? []
  }
  catch {
    staffPending.value = []
  }
}

function openStaffEntry(eventId: number) {
  staffDialogEventId.value = eventId
  staffDialogOpen.value = true
}

async function onStaffSaved() {
  await Promise.all([fetchStaffPending(), fetchOverview()])
  if (focusedAthleteId.value)
    await fetchHistory(focusedAthleteId.value, historicalPagination.value?.currentPage ?? 1)
}

// --------------------
// DURATA SESSIONE (correzione staff)
// --------------------
// Stesso limite del backend (RpeProcessor.MaxDurationMinutes)
const MAX_DURATION_MINUTES = 600
const editingDurationId = ref<number | null>(null)
const durationDraft = ref<string | number>('')
const savingDuration = ref(false)

// Durata usata nel carico: quella inserita, altrimenti la prevista
function effectiveDuration(entry: RpeHistoricalEntryDto) {
  return entry.durationMinutes ?? entry.plannedDurationMinutes ?? null
}

function startEditDuration(entry: RpeHistoricalEntryDto) {
  editingDurationId.value = entry.id
  durationDraft.value = effectiveDuration(entry) ?? ''
}

function cancelEditDuration() {
  editingDurationId.value = null
  durationDraft.value = ''
}

async function saveDuration(entry: RpeHistoricalEntryDto) {
  const raw = String(durationDraft.value).trim()
  const minutes = Number(raw)
  if (raw === '' || !Number.isInteger(minutes) || minutes < 0 || minutes > MAX_DURATION_MINUTES) {
    notifications.error(t('rpe.duration.invalid', { max: MAX_DURATION_MINUTES }))
    return
  }
  savingDuration.value = true
  try {
    const res = await athleteApi.updateRpeDuration(entry.id, minutes)
    // In caso di isSuccess = false il messaggio lo mostra già l'interceptor
    if (res.data.isSuccess) {
      entry.durationMinutes = minutes
      cancelEditDuration()
      notifications.success(t('rpe.duration.saved'))
    }
  }
  catch {
    notifications.error(t('rpe.duration.error'))
  }
  finally {
    savingDuration.value = false
  }
}

// --- LOGIC ---
const focusedAthlete = computed(() =>
  athletesOverview.value.find(a => a.athleteId === focusedAthleteId.value) ?? null,
)

function toggleFocus(id: number) {
  focusedAthleteId.value = id
  fetchHistory(id, 1)
}

function goBack() {
  focusedAthleteId.value = null
  historicalPagination.value = null
  cancelEditDuration()
}

// --- UI HELPERS ---

function getRpeColor(val: number) {
  if (val === 0)
    return 'bg-muted text-muted-foreground border-border'
  if (val <= 2)
    return 'bg-success/10 text-success-ink border-success/20'
  if (val <= 4)
    return 'bg-warning/10 text-warning-ink border-warning/20'
  if (val <= 6)
    return 'bg-warning/10 text-warning-ink border-warning/20'
  if (val <= 8)
    return 'bg-danger/10 text-danger-ink border-danger/20'
  return 'bg-danger/15 text-danger-ink border-danger/25'
}

function getRpeDotColor(val: number) {
  if (val === 0) return 'bg-muted-foreground'
  if (val <= 2) return 'bg-success'
  if (val <= 4) return 'bg-warning'
  if (val <= 6) return 'bg-caution'
  if (val <= 8) return 'bg-danger'
  return 'bg-critical'
}

function getRpeBarColor(val: number) {
  if (val === 0) return 'bg-muted'
  if (val <= 2) return 'bg-success'
  if (val <= 4) return 'bg-warning'
  if (val <= 6) return 'bg-caution'
  if (val <= 8) return 'bg-danger'
  return 'bg-critical'
}

function getRpeLabel(val: number) {
  if (val === 0)
    return t('rpe.labels.none')
  if (val <= 2)
    return t('rpe.labels.light')
  if (val <= 4)
    return t('rpe.labels.moderate')
  if (val <= 6)
    return t('rpe.labels.challenging')
  if (val <= 8)
    return t('rpe.labels.hard')
  return t('rpe.labels.maximal')
}

function formatDate(dateStr: string | null | undefined) {
  if (!dateStr)
    return '-'
  try {
    return new Date(dateStr).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  }
  catch {
    return String(dateStr)
  }
}

const _hasOverview = computed(() => (athletesOverview.value && athletesOverview.value.length > 0))
const hasHistoryItems = computed(() => !!(historicalPagination.value && historicalPagination.value.items && historicalPagination.value.items.length > 0))

const filteredOverview = computed(() => {
  if (selectedAthleteFilter.value === '__all__') {
    return athletesOverview.value
  }
  return athletesOverview.value.filter(a => String(a.athleteId) === selectedAthleteFilter.value)
})

const athleteFilterOptions = computed(() => [
  ...athletesOverview.value.map(a => ({ id: String(a.athleteId), name: a.athleteName })),
])

// --------------------
// STATS & CHARTS
// --------------------
const rpeStats = computed(() => {
  const items = athletesOverview.value
  if (!items.length) return null
  const avg = items.reduce((s, a) => s + a.rpe, 0) / items.length
  const atRisk = items.filter(a => a.rpe >= 7).length
  const safe = items.filter(a => a.rpe > 0 && a.rpe <= 4).length
  return { total: items.length, avg: +avg.toFixed(1), atRisk, safe }
})

const rpeDistributionSeries = computed<number[]>(() => {
  const counts: [number, number, number, number, number, number] = [0, 0, 0, 0, 0, 0]
  for (const a of athletesOverview.value) {
    if (a.rpe === 0) counts[0]++
    else if (a.rpe <= 2) counts[1]++
    else if (a.rpe <= 4) counts[2]++
    else if (a.rpe <= 6) counts[3]++
    else if (a.rpe <= 8) counts[4]++
    else counts[5]++
  }
  return counts
})

const rpeDistributionOptions = computed<ApexOptions>(() => ({
  labels: [t('rpe.zones.rest'), t('rpe.zones.light'), t('rpe.zones.moderate'), t('rpe.zones.challenging'), t('rpe.zones.hard'), t('rpe.zones.maximal')],
  // Zone ordinate di rischio: neutro → stati (verde, giallo, arancio, rosso, rosso scuro)
  colors: [neutral.value.axis, chartStatus.value.success, chartStatus.value.warning, chartStatus.value.caution, chartStatus.value.danger, chartStatus.value.critical],
  legend: { show: false },
  plotOptions: { pie: { donut: { size: '68%', labels: { show: true, total: { show: true, label: t('rpe.athletes'), fontSize: '11px', fontWeight: 700, formatter: () => String(athletesOverview.value.length) } } } } },
  tooltip: { y: { formatter: (v: number) => t('rpe.athletesCount', { count: v }) } },
  stroke: { width: 2, colors: [neutral.value.surface] },
}))

const historySparklineSeries = computed(() => {
  if (!historicalPagination.value?.items?.length) return []
  const items = [...historicalPagination.value.items].reverse()
  return [{ name: 'RPE', data: items.map(e => e.rpe) }]
})

const historySparklineCategories = computed(() => {
  if (!historicalPagination.value?.items?.length) return []
  return [...historicalPagination.value.items].reverse().map(e => formatDate(e.sessionDate))
})

const historySparklineOptions = computed<ApexOptions>(() => ({
  fill: { type: 'gradient', gradient: { shadeIntensity: 0, opacityFrom: 0.3, opacityTo: 0.02 } },
  xaxis: {
    categories: historySparklineCategories.value,
    labels: { rotate: -30 },
  },
  yaxis: { min: 0, max: 10, tickAmount: 5, labels: { formatter: (v: number) => v.toFixed(0) } },
  markers: { size: 4, strokeWidth: 0 },
  legend: { show: false },
  tooltip: { y: { formatter: (v: number) => `RPE ${v}/10` } },
  annotations: {
    yaxis: [
      { y: 7, borderColor: chartStatus.value.danger, borderWidth: 1, strokeDashArray: 4, label: { text: t('rpe.riskThreshold'), borderWidth: 0, style: { fontSize: '10px', color: chartStatus.value.danger, background: 'transparent' } } },
    ],
  },
}))

onMounted(() => {
  fetchOverview()
  fetchStaffPending()
})
</script>

<template>
  <div class="min-h-full bg-background">

    <!-- ── OVERVIEW VIEW ─────────────────────────────────────────── -->
    <template v-if="!focusedAthleteId">
      <PageHeader :icon="Activity" :title="t('rpe.dashboardTitle')" :description="t('rpe.pageDescription')" />

      <div class="space-y-5">
        <!-- RPE da inserire dallo staff -->
        <div v-if="staffPending.length" class="rounded-xl border border-border/60 bg-card p-4 space-y-2">
          <p class="text-xs font-semibold text-foreground">
            {{ t('rpe.staffPending.title') }}
          </p>
          <div
            v-for="ev in staffPending"
            :key="ev.eventId"
            class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2"
          >
            <div class="min-w-0">
              <p class="text-sm font-semibold text-foreground truncate">
                {{ ev.title }}
              </p>
              <p class="text-xs text-muted-foreground">
                {{ formatDate(ev.date) }} · {{ t('rpe.staffPending.missing', { n: ev.pendingCount }) }}
              </p>
            </div>
            <Button size="sm" variant="secondary" @click="openStaffEntry(ev.eventId)">
              {{ t('rpe.staffPending.action') }}
            </Button>
          </div>
        </div>

        <!-- Filter + Legend row -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Select v-model="selectedAthleteFilter">
            <SelectTrigger class="h-9 w-full sm:w-52 text-sm border-border/60">
              <SelectValue :placeholder="t('common.all') || 'Tutti gli atleti'" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">
                {{ t('common.all') || 'Tutti gli atleti' }}
              </SelectItem>
              <SelectItem v-for="opt in athleteFilterOptions" :key="opt.id" :value="opt.id">
                {{ opt.name }}
              </SelectItem>
            </SelectContent>
          </Select>

          <!-- Inline legend -->
          <div class="flex items-center gap-3 text-[11px] text-muted-foreground flex-wrap">
            <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-success inline-block" />0–2 {{ t('rpe.labels.light') }}</span>
            <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-warning inline-block" />3–4 {{ t('rpe.labels.moderate') }}</span>
            <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-caution inline-block" />5–6 {{ t('rpe.labels.challenging') }}</span>
            <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-danger inline-block" />7–8 {{ t('rpe.labels.hard') }}</span>
            <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-critical inline-block" />9–10 {{ t('rpe.labels.maximal') }}</span>
          </div>
        </div>

        <!-- Stats + Distribution Chart -->
        <div v-if="!loading && rpeStats" class="flex flex-col lg:flex-row gap-4">
          <!-- Stat cards -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
            <div class="rounded-xl border border-border/60 bg-card p-4 flex flex-col gap-1.5">
              <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{{ t('rpe.kpi.totalAthletes') }}</p>
              <p class="text-2xl font-black text-foreground">{{ rpeStats.total }}</p>
            </div>
            <div class="rounded-xl border border-border/60 bg-card p-4 flex flex-col gap-1.5">
              <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{{ t('rpe.kpi.avgRpe') }}</p>
              <p
                class="text-2xl font-black"
                :class="rpeStats.avg >= 7 ? 'text-danger-ink' : rpeStats.avg >= 5 ? 'text-warning-ink' : 'text-success-ink'"
              >
                {{ rpeStats.avg }}
              </p>
            </div>
            <div class="rounded-xl border border-border/60 bg-card p-4 flex flex-col gap-1.5">
              <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{{ t('rpe.kpi.atRisk') }}</p>
              <p class="text-2xl font-black" :class="rpeStats.atRisk > 0 ? 'text-danger-ink' : 'text-success-ink'">
                {{ rpeStats.atRisk }}
              </p>
            </div>
            <div class="rounded-xl border border-border/60 bg-card p-4 flex flex-col gap-1.5">
              <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{{ t('rpe.kpi.greenZone') }}</p>
              <p class="text-2xl font-black text-success-ink">{{ rpeStats.safe }}</p>
            </div>
          </div>
          <!-- Donut chart -->
          <div class="rounded-xl border border-border/60 bg-card p-4 lg:w-56 shrink-0">
            <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">{{ t('rpe.zonesTitle') }}</p>
            <AppChart type="donut" :height="168" :loading="loading" :options="rpeDistributionOptions" :series="rpeDistributionSeries" />
          </div>
        </div>

        <!-- Athletes Grid -->
        <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="i in 6" :key="i" class="h-44 bg-muted/30 rounded-xl animate-pulse border border-border/40" />
        </div>

        <div v-else-if="filteredOverview.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <button
            v-for="athlete in filteredOverview"
            :key="athlete.athleteId"
            class="group text-left rounded-xl border border-border/60 bg-card hover:border-primary/40 hover:shadow-md transition-all duration-200 p-5 flex flex-col gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            @click="toggleFocus(athlete.athleteId)"
          >
            <!-- Header row -->
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <User2 class="w-4 h-4 text-primary" />
                </div>
                <span class="text-sm font-semibold text-foreground truncate leading-tight">{{ athlete.athleteName }}</span>
              </div>
              <Badge variant="secondary" class="text-[10px] font-semibold shrink-0">
                {{ t('rpe.lastSession') }}
              </Badge>
            </div>

            <!-- Session info -->
            <div class="grid grid-cols-2 gap-2 text-xs">
              <div class="space-y-0.5">
                <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{{ t('rpe.sessionType') }}</p>
                <p class="font-semibold text-foreground truncate">{{ athlete.sessionType }}</p>
              </div>
              <div class="space-y-0.5">
                <p class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{{ t('rpe.date') }}</p>
                <p class="font-semibold text-foreground">{{ formatDate(athlete.sessionDate) }}</p>
              </div>
            </div>

            <!-- RPE bar -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">RPE</span>
                <div class="flex items-center gap-1.5">
                  <span :class="['text-xs font-bold px-2 py-0.5 rounded-md border', getRpeColor(athlete.rpe)]">
                    {{ athlete.rpe }}/10 · {{ getRpeLabel(athlete.rpe) }}
                  </span>
                </div>
              </div>
              <div class="h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="getRpeBarColor(athlete.rpe)"
                  :style="{ width: `${athlete.rpe * 10}%` }"
                />
              </div>
            </div>
          </button>
        </div>

        <!-- Empty state -->
        <EmptyState v-else :icon="User2" class="py-24" :title="t('common.noRecords')" :description="t('rpe.noAthletes')" />
      </div>
    </template>

    <!-- ── HISTORY VIEW ───────────────────────────────────────────── -->
    <template v-else-if="focusedAthlete">
      <!-- Header -->
      <div class="sticky top-(--header-height) z-[5] -mx-4 -mt-4 mb-4 lg:-mx-6 lg:-mt-6 lg:mb-6 border-b border-border/60 bg-background/95 backdrop-blur-sm">
        <div class="px-4 lg:px-6 py-3 md:py-4 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3 min-w-0">
            <button
              class="flex items-center justify-center w-8 h-8 rounded-lg border border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors shrink-0"
              @click="goBack"
            >
              <ArrowLeft class="w-4 h-4" />
            </button>
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <User2 class="w-4 h-4 text-primary" />
              </div>
              <div class="min-w-0">
                <h2 class="text-sm font-semibold text-foreground leading-none truncate">{{ focusedAthlete.athleteName }}</h2>
                <p class="text-xs text-muted-foreground mt-0.5">{{ t('rpe.historyDetail') }}</p>
              </div>
            </div>
          </div>
          <Badge variant="secondary" class="text-[10px] font-semibold shrink-0">
            <TrendingUp class="w-3 h-3 mr-1" />{{ t('rpe.historyTitle') }}
          </Badge>
        </div>
      </div>

      <div class="space-y-3">
        <!-- RPE Trend Sparkline -->
        <div v-if="!loadingHistory && hasHistoryItems" class="rounded-xl border border-border/60 bg-card p-4">
          <p class="text-xs font-semibold text-foreground leading-none">{{ t('rpe.trendTitle') }}</p>
          <p class="text-[10px] text-muted-foreground mt-0.5 mb-2">{{ t('rpe.trendSubtitle') }}</p>
          <AppChart type="area" :height="150" :options="historySparklineOptions" :series="historySparklineSeries" />
        </div>

        <!-- Loading -->
        <div v-if="loadingHistory" class="space-y-3">
          <div v-for="i in 5" :key="i" class="h-24 bg-muted/30 rounded-xl animate-pulse border border-border/40" />
        </div>

        <!-- History entries -->
        <template v-else-if="hasHistoryItems">
          <div
            v-for="entry in historicalPagination?.items"
            :key="entry.id"
            class="rounded-xl border border-border/60 bg-card p-5 space-y-3 hover:border-border transition-colors"
          >
            <!-- Row 1: date + rpe badge -->
            <div class="flex items-start justify-between gap-3">
              <div class="space-y-0.5">
                <p class="text-sm font-semibold text-foreground leading-none">{{ formatDate(entry.sessionDate) }}</p>
                <p v-if="entry.nomeSessione" class="text-xs text-muted-foreground">{{ entry.nomeSessione }}</p>
              </div>
              <span :class="['text-sm font-bold px-3 py-1 rounded-lg border shrink-0', getRpeColor(entry.rpe)]">
                {{ entry.rpe }}<span class="text-[10px] font-medium opacity-70">/10</span>
              </span>
            </div>

            <!-- RPE bar -->
            <div class="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                class="h-full rounded-full transition-all duration-500"
                :class="getRpeBarColor(entry.rpe)"
                :style="{ width: `${entry.rpe * 10}%` }"
              />
            </div>

            <!-- Meta row -->
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span class="flex items-center gap-1">
                <span :class="['w-1.5 h-1.5 rounded-full inline-block', getRpeDotColor(entry.rpe)]" />
                {{ entry.sessionType }}
              </span>
              <span v-if="entry.targetRpe" class="flex items-center gap-1">
                {{ t('rpe.targetLabel') }}: <strong class="text-foreground">{{ entry.targetRpe }}/10</strong>
              </span>
              <!-- Durata: modificabile dallo staff -->
              <span v-if="editingDurationId === entry.id" class="flex items-center gap-1">
                <Clock class="w-3 h-3" />
                <Input
                  v-model="durationDraft"
                  type="number"
                  min="0"
                  :max="MAX_DURATION_MINUTES"
                  step="1"
                  class="h-7 w-20 text-xs"
                  :aria-label="t('rpe.duration.label')"
                  :disabled="savingDuration"
                  @keydown.enter.prevent="saveDuration(entry)"
                  @keydown.esc.prevent="cancelEditDuration"
                />
                <span>{{ t('rpe.duration.unitMin') }}</span>
                <Button variant="ghost" size="icon" class="h-7 w-7" :title="t('rpe.duration.save')" :disabled="savingDuration" @click="saveDuration(entry)">
                  <Check class="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" class="h-7 w-7" :title="t('rpe.duration.cancel')" :disabled="savingDuration" @click="cancelEditDuration">
                  <X class="w-3.5 h-3.5" />
                </Button>
              </span>
              <span v-else class="flex items-center gap-1">
                <Clock class="w-3 h-3" />
                {{ t('rpe.duration.label') }}:
                <strong class="text-foreground">
                  {{ effectiveDuration(entry) != null ? t('rpe.duration.minutes', { n: effectiveDuration(entry) }) : t('rpe.duration.notSet') }}
                </strong>
                <span v-if="entry.durationMinutes == null && entry.plannedDurationMinutes != null" class="text-muted-foreground/70">({{ t('rpe.duration.planned') }})</span>
                <button
                  type="button"
                  class="ml-0.5 p-1 rounded hover:bg-muted/60 hover:text-foreground transition-colors"
                  :title="t('rpe.duration.edit')"
                  :aria-label="t('rpe.duration.edit')"
                  @click="startEditDuration(entry)"
                >
                  <Pencil class="w-3 h-3" />
                </button>
              </span>
              <Badge v-if="entry.enteredByStaff" variant="secondary" class="text-[10px] font-semibold">
                {{ t('rpe.enteredByStaff') }}
              </Badge>
              <span v-if="entry.rpeStatus" class="font-medium text-foreground/70">{{ entry.rpeStatus }}</span>
              <span v-if="entry.notes" class="italic text-muted-foreground/70">{{ entry.notes }}</span>
            </div>
          </div>
        </template>

        <!-- Empty history -->
        <EmptyState v-else :icon="History" class="py-20" :title="t('rpe.noHistory')" />

        <!-- Pagination -->
        <div v-if="historicalPagination && historicalPagination.totalPages > 1" class="flex items-center justify-between pt-2 border-t border-border/60">
          <Button
            variant="outline" size="sm"
            class="h-8 px-3 text-xs font-medium gap-1.5 border-border/60"
            :disabled="!historicalPagination.hasPrevious"
            @click="fetchHistory(focusedAthleteId!, historicalPagination.currentPage - 1)"
          >
            <ChevronLeft class="w-3.5 h-3.5" />{{ t('common.prev') }}
          </Button>
          <span class="text-xs text-muted-foreground font-medium">
            {{ t('rpe.pagination.pageInfo', { current: historicalPagination.currentPage, total: historicalPagination.totalPages }) }}
          </span>
          <Button
            variant="outline" size="sm"
            class="h-8 px-3 text-xs font-medium gap-1.5 border-border/60"
            :disabled="!historicalPagination.hasNext"
            @click="fetchHistory(focusedAthleteId!, historicalPagination.currentPage + 1)"
          >
            {{ t('common.next') }}<ChevronRight class="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </template>

    <StaffRpeEntryDialog v-model:open="staffDialogOpen" :event-id="staffDialogEventId" @saved="onStaffSaved" />
  </div>
</template>
