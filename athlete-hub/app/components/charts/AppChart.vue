<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { Component, HTMLAttributes } from 'vue'
import { BarChart3 } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import EmptyState from '@/components/common/EmptyState.vue'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type ChartType = 'area' | 'line' | 'bar' | 'histogram' | 'pie' | 'donut' | 'radialBar' | 'rangeBar' | 'scatter' | 'bubble' | 'heatmap' | 'candlestick' | 'radar' | 'polarArea'

const props = withDefaults(defineProps<{
  type: ChartType
  series: ApexOptions['series']
  options?: ApexOptions
  height?: number | string
  loading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyIcon?: Component
  class?: HTMLAttributes['class']
}>(), {
  options: () => ({}),
  height: 260,
  loading: false,
})

const VueApexCharts = defineAsyncComponent(() => import('vue3-apexcharts'))

const { t } = useI18n()
const { baseOptions, isDark } = useChartTheme()

const mergedOptions = computed<ApexOptions>(() =>
  mergeChartOptions(baseOptions.value, { ...props.options, chart: { ...props.options.chart, type: props.type } }),
)

/** Vero se nessuna serie contiene almeno un valore numerico. */
const isEmpty = computed(() => {
  const series = props.series as unknown[] | undefined
  if (!series?.length)
    return true
  const hasValue = (v: unknown): boolean => {
    if (typeof v === 'number')
      return Number.isFinite(v)
    if (Array.isArray(v))
      return v.some(hasValue)
    if (v && typeof v === 'object') {
      const o = v as { y?: unknown, data?: unknown }
      return 'data' in o ? hasValue(o.data) : hasValue(o.y)
    }
    return false
  }
  return !series.some(hasValue)
})

const cssHeight = computed(() => typeof props.height === 'number' ? `${props.height}px` : props.height)
</script>

<template>
  <div data-slot="app-chart" :class="cn('w-full min-w-0', props.class)" :style="{ minHeight: cssHeight }">
    <Skeleton v-if="loading" class="w-full rounded-lg" :style="{ height: cssHeight }" />
    <EmptyState
      v-else-if="isEmpty"
      compact
      :icon="emptyIcon ?? BarChart3"
      :title="emptyTitle ?? t('charts.empty.title')"
      :description="emptyDescription ?? t('charts.empty.description')"
      class="h-full"
      :style="{ minHeight: cssHeight }"
    />
    <ClientOnly v-else>
      <VueApexCharts
        :key="isDark ? 'dark' : 'light'"
        :type="type"
        width="100%"
        :height="height"
        :options="mergedOptions"
        :series="series"
      />
    </ClientOnly>
  </div>
</template>
