<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { SleepResponseDto } from '@/types/api'
import { SleepDataSource } from '@/types/api'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AppChart from '@/components/charts/AppChart.vue'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const props = defineProps<{
  history: SleepResponseDto[]
  loading: boolean
}>()

const { t } = useI18n()

const sorted = computed(() =>
  [...props.history]
    .filter(e => e.source === SleepDataSource.Device)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
)

const categories = computed(() => sorted.value.map(e => {
  const d = new Date(e.date)
  return `${d.getDate()}/${d.getMonth() + 1}`
}))

const series = computed(() => [
  {
    name: t('sleep.stages.deep'),
    data: sorted.value.map(e => e.deepSleepHours ?? 0),
  },
  {
    name: t('sleep.stages.rem'),
    data: sorted.value.map(e => e.remSleepHours ?? 0),
  },
  {
    name: t('sleep.stages.core'),
    data: sorted.value.map(e => {
      const total = e.hoursSlept ?? 0
      const deep = e.deepSleepHours ?? 0
      const rem = e.remSleepHours ?? 0
      const awake = e.awakeTime ?? 0
      return Math.max(0, total - deep - rem - awake)
    }),
  },
  {
    name: t('sleep.stages.awake'),
    data: sorted.value.map(e => e.awakeTime ?? 0),
  },
])

const chartOptions = computed<ApexOptions>(() => ({
  chart: { stacked: true },
  plotOptions: {
    bar: { borderRadiusWhenStacked: 'last' },
  },
  stroke: { width: 1, colors: ['transparent'] },
  xaxis: { categories: categories.value },
  yaxis: {
    labels: { formatter: (v: number) => `${v.toFixed(1)}h` },
  },
  tooltip: {
    shared: true,
    intersect: false,
    y: { formatter: (v: number) => `${v?.toFixed(1)}h` },
  },
}))
</script>

<template>
  <Card>
    <CardHeader class="pb-2">
      <CardTitle class="text-sm font-black uppercase tracking-widest text-muted-foreground">
        {{ t('sleep.chart.distributionTitle') }}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <AppChart
        type="bar"
        :height="220"
        :loading="loading"
        :options="chartOptions"
        :series="sorted.length ? series : []"
        :empty-title="t('sleep.noData')"
        empty-description=""
      />
    </CardContent>
  </Card>
</template>
