<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { SleepResponseDto } from '@/types/api'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppChart from '@/components/charts/AppChart.vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const props = defineProps<{
  history: SleepResponseDto[]
  selectedDate: string | null
  loading: boolean
}>()

const emit = defineEmits<{ (e: 'select-date', date: string): void }>()

const { t } = useI18n()
const { palette, status } = useChartTheme()

const sorted = computed(() =>
  [...props.history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
)

const categories = computed(() => sorted.value.map((e) => {
  const d = new Date(e.date)
  return `${d.getDate()}/${d.getMonth() + 1}`
}))

const hoursSeries = computed(() => [{
  name: t('sleep.chart.hoursSlept'),
  data: sorted.value.map(e => e.hoursSlept ?? null),
}])

// Qualità su scala 0-100 %: grafico a parte, mai su un secondo asse
const qualitySeries = computed(() => [{
  name: t('sleep.chart.quality'),
  data: sorted.value.map(e => e.sleepQuality ?? null),
}])

const selectEvent = {
  dataPointSelection: (_e: Event, _ctx: unknown, config: { dataPointIndex: number }) => {
    const entry = sorted.value[config.dataPointIndex]
    if (entry)
      emit('select-date', entry.date)
  },
}

const hoursOptions = computed<ApexOptions>(() => ({
  chart: { group: 'sleep-trend', id: 'sleep-hours', events: selectEvent },
  colors: [palette.value[0]],
  fill: { type: 'gradient', gradient: { shadeIntensity: 0, opacityFrom: 0.35, opacityTo: 0.02 } },
  markers: { size: 4, strokeWidth: 0, hover: { size: 6 } },
  xaxis: { categories: categories.value, labels: { show: false } },
  yaxis: { min: 0, max: 12, tickAmount: 4, labels: { minWidth: 32, formatter: (v: number) => `${v}h` } },
  tooltip: { shared: true, intersect: false, y: { formatter: (v: number) => `${v?.toFixed(1)}h` } },
  legend: { show: false },
  annotations: {
    yaxis: [{
      y: 7,
      y2: 9,
      borderColor: 'transparent',
      fillColor: status.value.success,
      opacity: 0.08,
      label: {
        text: t('sleep.chart.optimalZone'),
        borderWidth: 0,
        style: { fontSize: '10px', color: status.value.success, background: 'transparent' },
      },
    }],
  },
}))

const qualityOptions = computed<ApexOptions>(() => ({
  chart: { group: 'sleep-trend', id: 'sleep-quality', events: selectEvent },
  colors: [palette.value[1]],
  markers: { size: 4, strokeWidth: 0, hover: { size: 6 } },
  xaxis: { categories: categories.value },
  yaxis: { min: 0, max: 100, tickAmount: 2, labels: { minWidth: 32, formatter: (v: number) => `${v.toFixed(0)}%` } },
  tooltip: { shared: true, intersect: false, y: { formatter: (v: number) => v != null ? `${v.toFixed(0)}%` : '—' } },
  legend: { show: false },
}))
</script>

<template>
  <Card>
    <CardHeader class="pb-2">
      <CardTitle class="text-sm font-black uppercase tracking-widest text-muted-foreground">
        {{ t('sleep.chart.trendTitle') }}
      </CardTitle>
    </CardHeader>
    <CardContent class="space-y-1">
      <AppChart
        v-if="loading || !history.length"
        type="area"
        :height="260"
        :loading="loading"
        :series="[]"
        :empty-title="t('sleep.noData')"
        empty-description=""
      />
      <template v-else>
        <p class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <span class="inline-block size-2 rounded-full bg-chart-1" />{{ t('sleep.chart.hoursSlept') }}
        </p>
        <AppChart type="area" :height="170" :options="hoursOptions" :series="hoursSeries" />
        <p class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <span class="inline-block size-2 rounded-full bg-chart-2" />{{ t('sleep.chart.quality') }}
        </p>
        <AppChart type="line" :height="120" :options="qualityOptions" :series="qualitySeries" />
      </template>
    </CardContent>
  </Card>
</template>
