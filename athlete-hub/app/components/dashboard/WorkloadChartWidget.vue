<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { WorkloadDataPointDto } from '~/types/api'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppChart from '~/components/charts/AppChart.vue'
import { axisLabels } from '~/lib/dashboardRange'
import { useDashboardStore } from '~/stores/dashboardStore'

const { t } = useI18n()
const dashboardStore = useDashboardStore()

const data = computed<WorkloadDataPointDto[]>(() => dashboardStore.filteredData?.workloadComparison ?? [])

const maxValue = computed(() => {
  const max = Math.max(...data.value.map(d => d.value), 1)
  // Round up to nearest 100 for clean grid lines
  return Math.ceil(max / 100) * 100
})

const total = computed(() => data.value.reduce((s, d) => s + d.value, 0))

const avgDaily = computed(() => {
  if (!data.value.length)
    return 0
  return Math.round(total.value / data.value.length)
})

const peakDay = computed(() => {
  return data.value.reduce((max, d) => d.value > max.value ? d : max, { label: '—', value: 0 })
})

type Band = 'normal' | 'medium' | 'high'

function band(value: number): Band {
  const ratio = value / maxValue.value
  if (ratio >= 0.85)
    return 'high'
  if (ratio >= 0.65)
    return 'medium'
  return 'normal'
}

const { palette, status } = useChartTheme()

const bandColor = computed<Record<Band, string>>(() => ({
  normal: palette.value[0] ?? '#257de0',
  medium: status.value.warning,
  high: status.value.danger,
}))

const series = computed(() => [{ name: t('dashboard.widget.workloadAnalysis'), data: data.value.map(d => d.value) }])

const chartOptions = computed<ApexOptions>(() => ({
  colors: data.value.map(d => bandColor.value[band(d.value)]),
  plotOptions: { bar: { distributed: true, columnWidth: '60%', borderRadius: data.value.length > 31 ? 1 : 4 } },
  stroke: { width: 0 },
  // Con molte barre si scrivono solo alcune date, orizzontali: il tooltip le ha tutte
  xaxis: {
    categories: axisLabels(data.value.map(d => d.label), 6),
    labels: { rotate: 0, trim: false, hideOverlappingLabels: false },
  },
  yaxis: { min: 0, max: maxValue.value, tickAmount: 4, labels: { formatter: (v: number) => `${Math.round(v)}` } },
  legend: { show: false },
  tooltip: {
    x: { formatter: (v: number, opts?: { dataPointIndex: number }) => data.value[opts?.dataPointIndex ?? -1]?.label ?? String(v) },
    y: { formatter: (v: number) => `${v}` },
  },
}))
</script>

<template>
  <div class="h-full flex flex-col gap-3">
    <!-- Header -->
    <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 shrink-0">
      <h3 class="text-base font-semibold text-foreground">
        {{ t('dashboard.widget.workloadAnalysis') }}
      </h3>
      <div class="flex items-center gap-4 text-xs text-muted-foreground">
        <span>
          <span class="font-semibold text-foreground">{{ total }}</span>
          {{ t('dashboard.workload.total') }}
        </span>
        <span>
          <span class="font-semibold text-foreground">{{ avgDaily }}</span>
          {{ t('dashboard.workload.avgLabel') }}
        </span>
      </div>
    </div>

    <!-- Chart -->
    <AppChart
      type="bar"
      class="flex-1 min-h-0"
      :height="180"
      :options="chartOptions"
      :series="series"
      :empty-title="t('dashboard.noData')"
      empty-description=""
    />

    <!-- Legend -->
    <div class="shrink-0 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground border-t border-border pt-2">
      <span class="flex items-center gap-1">
        <span class="inline-block w-2.5 h-2.5 rounded-sm bg-chart-1" />
        {{ t('dashboard.workload.legendNormal') }}
      </span>
      <span class="flex items-center gap-1">
        <span class="inline-block w-2.5 h-2.5 rounded-sm bg-warning" />
        {{ t('dashboard.workload.legendMedium') }}
      </span>
      <span class="flex items-center gap-1">
        <span class="inline-block w-2.5 h-2.5 rounded-sm bg-danger" />
        {{ t('dashboard.workload.legendHigh') }}
      </span>
      <span class="ml-auto text-foreground font-medium">
        {{ t('dashboard.workload.peak') }}: {{ peakDay.label }} ({{ peakDay.value }})
      </span>
    </div>
  </div>
</template>
