/**
 * 📊 DASHBOARD STORE - CENTRALIZZATO
 *
 * Gestisce lo stato della dashboard con:
 * - Caching intelligente
 * - Auto-refresh / polling
 * - Error tracking
 * - Real-time updates
 *
 * Save as: app/stores/dashboardStore.ts
 */

import type { TimeRange } from '~/lib/dashboardRange'
import type { CoachDashboardSummaryDto, FilterState } from '~/types/api'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useErrorHandler } from '~/composables/useErrorHandler'
import { filterAgendaByDate, rangeDates, rangeOfDates, toTimeRange } from '~/lib/dashboardRange'
import { useDashboardService } from '~/services/dataService'

export const useDashboardStore = defineStore('dashboard', () => {
  // Unica fonte dell'intervallo (selectedTimeRange) e dei dati (dataService)
  const selectedTimeRange = ref<TimeRange>('7d')
  const dataService = useDashboardService(() => rangeDates(selectedTimeRange.value))
  const handler = useErrorHandler({ component: 'DashboardStore' })
  let pollingInterval: ReturnType<typeof setInterval> | null = null
  // Il polling gira solo mentre la dashboard è aperta
  let active = false

  // State
  const data = computed<CoachDashboardSummaryDto | null>(() => dataService.data.value)
  // 'disabled' = aggiornamento manuale
  const refreshIntervalKey = ref('5m')
  const autoRefreshEnabled = computed(() => refreshIntervalKey.value !== 'disabled')
  let previousIntervalKey = '5m'

  // Arriva qui solo l'errore della richiesta più recente: il selettore torna all'intervallo
  // dei dati a video. Senza dati resta la scelta fatta.
  const reportError = (err: unknown) => {
    const shown = dataService.dataRange.value
    if (shown)
      selectedTimeRange.value = rangeOfDates(shown)
    handler.handleError(err instanceof Error ? err : new Error(String(err)))
  }

  // Load data and setup auto-refresh
  const initialize = async () => {
    restorePreferences()
    active = true
    try {
      await dataService.fetch()
    }
    catch (err) {
      reportError(err)
    }
    // Anche dopo un errore: il polling riprova da solo
    if (active && autoRefreshEnabled.value)
      startPolling()
  }

  // Fetch fresh data
  const refresh = async () => {
    try {
      await dataService.refresh()
    }
    catch (err) {
      reportError(err)
    }
  }

  // Auto-refresh with polling
  function stopPolling() {
    if (pollingInterval) {
      clearInterval(pollingInterval)
      pollingInterval = null
    }
  }

  function startPolling() {
    stopPolling()
    pollingInterval = dataService.startPolling(intervalMs(refreshIntervalKey.value))
  }

  // Applica l'intervallo di aggiornamento scelto, se la dashboard è aperta
  function setRefreshKey(key: string) {
    if (key === 'disabled' && refreshIntervalKey.value !== 'disabled')
      previousIntervalKey = refreshIntervalKey.value
    refreshIntervalKey.value = key
    stopPolling()
    if (!active || !autoRefreshEnabled.value)
      return
    startPolling()
    dataService.fetch().catch(reportError)
  }

  const toggleAutoRefresh = () => {
    setRefreshKey(autoRefreshEnabled.value ? 'disabled' : previousIntervalKey)
    savePreferences()
  }

  const dispose = () => {
    active = false
    stopPolling()
  }

  // Change time range — also loads the matching data
  const setTimeRange = (range: string) => {
    selectedTimeRange.value = toTimeRange(range)
    dataService.fetch().catch(reportError)
  }

  // Summary analytics
  const summary = computed(() => {
    if (!data.value) {
      return {
        totalAthletes: 0,
        healthyAthletes: 0,
        atRiskAthletes: 0,
        totalWorkload: 0,
        averageReadiness: 0,
      }
    }

    return {
      totalAthletes: data.value.totalMonitoredAthletes || 0,
      healthyAthletes: data.value.healthDistribution?.find(h => h.status === 'Healthy')?.count || 0,
      atRiskAthletes: data.value.healthDistribution?.find(h => h.status === 'At Risk')?.count || 0,
      totalWorkload: data.value.workloadComparison?.reduce((sum, w) => sum + w.value, 0) || 0,
      averageReadiness: data.value.athleteStatusMatrix
        ? Math.round(
            data.value.athleteStatusMatrix.reduce((sum, a) => sum + a.readiness, 0)
            / data.value.athleteStatusMatrix.length,
          )
        : 0,
    }
  })

  // ─── Persistence ─────────────────────────────────────────────────────────
  const PERSIST_KEY = 'dashboard:preferences'
  const INTERVAL_MS: Record<string, number> = {
    '1m': 60000, '5m': 300000, '10m': 600000, '15m': 900000, '30m': 1800000,
  }
  function intervalMs(key: string): number {
    return INTERVAL_MS[key] ?? 300000
  }
  const visibleWidgets = ref<string[]>(['kpi', 'workload', 'risk', 'athleteTable', 'health', 'agenda'])

  // Local filters (from AdvancedFilterModal)
  const filters = ref<FilterState | null>(null)

  function savePreferences() {
    try {
      localStorage.setItem(PERSIST_KEY, JSON.stringify({
        timeRange: selectedTimeRange.value,
        filters: filters.value,
        refreshIntervalKey: refreshIntervalKey.value,
        visibleWidgets: visibleWidgets.value,
      }))
    }
    catch { /* storage unavailable */ }
  }

  function restorePreferences() {
    try {
      const raw = localStorage.getItem(PERSIST_KEY)
      if (!raw)
        return
      const prefs = JSON.parse(raw) as {
        timeRange?: string
        filters?: FilterState | null
        refreshIntervalKey?: string
        visibleWidgets?: string[]
      }
      if (prefs.timeRange)
        selectedTimeRange.value = toTimeRange(prefs.timeRange)
      if (prefs.filters)
        filters.value = prefs.filters
      if (prefs.refreshIntervalKey)
        refreshIntervalKey.value = prefs.refreshIntervalKey
      if (prefs.visibleWidgets && prefs.visibleWidgets.length > 0)
        visibleWidgets.value = prefs.visibleWidgets
    }
    catch { /* ignore */ }
  }

  const setFilter = (f: FilterState) => {
    filters.value = f
    dataService.invalidate()
    savePreferences()
  }

  const clearFilters = () => {
    filters.value = null
    savePreferences()
  }

  // How many filter dimensions are currently active
  const activeFilterCount = computed(() => {
    const f = filters.value
    if (!f)
      return 0
    let n = 0
    if (f.athletes.length > 0)
      n++
    if (f.dateRange?.from || f.dateRange?.to)
      n++
    if (f.metrics.readiness[0] !== 0 || f.metrics.readiness[1] !== 100)
      n++
    return n
  })

  // Client-side filtered view of data — ALL display components read from here
  const filteredData = computed(() => {
    if (!data.value)
      return null
    const f = filters.value
    const hasAthleteFilter = f && f.athletes.length > 0
    const hasReadinessFilter = f && (f.metrics.readiness[0] !== 0 || f.metrics.readiness[1] !== 100)
    const hasDateFilter = f && (f.dateRange?.from || f.dateRange?.to)
    if (!hasAthleteFilter && !hasReadinessFilter && !hasDateFilter)
      return data.value

    const result = { ...data.value }

    // Build name set: prefer pre-resolved names from the filter (set by the modal),
    // which avoids depending on agenda items to discover the mapping.
    let selectedNames: Set<string> | null = null
    if (hasAthleteFilter) {
      if (f!.athleteNames && f!.athleteNames.length > 0) {
        selectedNames = new Set(f!.athleteNames)
      }
      else {
        // Fallback: resolve via upcomingAgenda (legacy / restored-from-storage filters)
        selectedNames = new Set(
          (data.value.upcomingAgenda ?? [])
            .filter(item => f!.athletes.includes(item.athleteId))
            .map(item => item.athleteFullName),
        )
      }
    }

    // Filter athleteStatusMatrix
    let matrix = data.value.athleteStatusMatrix ?? []
    if (hasReadinessFilter) {
      const [min, max] = f!.metrics.readiness
      matrix = matrix.filter(a => a.readiness >= min && a.readiness <= max)
    }
    if (selectedNames && selectedNames.size > 0)
      matrix = matrix.filter(a => selectedNames!.has(a.name))
    result.athleteStatusMatrix = matrix

    // Recompute aggregate KPI fields from the filtered matrix
    // (these are the values shown in MetricCard KPIs)
    result.totalMonitoredAthletes = matrix.length
    if (matrix.length > 0) {
      result.averageReadinessScore = Math.round(
        matrix.reduce((s, a) => s + a.readiness, 0) / matrix.length,
      )
      result.criticalAcwrCount = matrix.filter(a => a.reasons?.some(r => r.code === 'ACWR_HIGH' || r.code === 'ACWR_DANGER')).length
    }
    else {
      result.averageReadinessScore = 0
      result.criticalAcwrCount = 0
    }

    // Filter riskAlerts
    if (selectedNames && selectedNames.size > 0)
      result.riskAlerts = (data.value.riskAlerts ?? []).filter(r => selectedNames!.has(r.athleteName))

    // Le date filtrano solo l'agenda; la scelta degli atleti no: i suoi elementi non dicono di chi sono
    if (hasDateFilter)
      result.upcomingAgenda = filterAgendaByDate(data.value.upcomingAgenda ?? [], f!.dateRange.from, f!.dateRange.to)

    return result
  })

  // Apply settings from DashboardSettings modal
  const applySettings = (s: { refreshInterval: string, defaultTimeRange: string, visibleWidgets?: string[] }) => {
    setRefreshKey(s.refreshInterval)
    if (s.defaultTimeRange && s.defaultTimeRange !== selectedTimeRange.value)
      setTimeRange(s.defaultTimeRange)
    if (s.visibleWidgets)
      visibleWidgets.value = s.visibleWidgets
    savePreferences()
  }

  // Normalize workload summary for UI
  const workload = computed(() => {
    if (!data.value)
      return { current: 0, trend: 0 }
    // Try to infer from workloadComparison or default values
    const arr = data.value.workloadComparison || []
    if (arr.length === 0)
      return { current: 0, trend: 0 }
    const current = Math.round(arr.reduce((s, x) => s + (x.value || 0), 0) / arr.length)
    // Simple trend estimation (placeholder)
    const first = arr[0]?.value ?? 0
    const last = arr[arr.length - 1]?.value ?? 0
    const trend = Math.round((last - first) / Math.max(1, first) * 100)
    return { current, trend }
  })

  // Computed getters
  const loading = computed(() => dataService.loading.value)
  const error = computed(() => dataService.error.value)
  const lastUpdated = dataService.lastUpdated
  // Expose a normalized athletes array for components expecting data.athletes
  const athletes = computed(() => {
    if (!data.value)
      return []
    // Prefer athleteStatusMatrix if present
    if (data.value.athleteStatusMatrix && data.value.athleteStatusMatrix.length > 0) {
      return data.value.athleteStatusMatrix.map(a => ({
        id: a.name ? a.name : 0,
        name: a.name,
        readinessScore: a.readiness,
        acwr: a.acwr,
        loadStatus: a.loadStatus,
        overallStatus: a.overallStatus,
        reasons: a.reasons,
      }))
    }

    // Fallback to athletesHealth dictionary
    if (data.value.athletesHealth) {
      return Object.values(data.value.athletesHealth).map(h => ({
        id: h.athleteId,
        name: `Athlete ${h.athleteId}`,
        readinessScore: h.readiness,
        acwr: h.acwr,
      }))
    }

    return []
  })

  // Anche chi modifica le impostazioni prima di aprire la dashboard parte da quelle salvate
  restorePreferences()

  return {
    // State
    data,
    loading,
    error,
    lastUpdated,
    autoRefreshEnabled,
    selectedTimeRange,
    summary,

    // Methods
    initialize,
    dispose,
    refresh,
    toggleAutoRefresh,
    setTimeRange,
    // Methods + compatibility
    setFilter,
    clearFilters,
    // Filtered data for display components
    filteredData,
    // Active filter count for UI badge
    activeFilterCount,
    // Widget visibility
    visibleWidgets: computed(() => visibleWidgets.value),
    // Apply settings from DashboardSettings
    applySettings,
    // Normalized fields
    athletes: computed(() => athletes.value),
    workload: computed(() => workload.value),
    filters: computed(() => filters.value),
    refreshIntervalKey,
  }
})
