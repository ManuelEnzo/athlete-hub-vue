<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import type { HTMLAttributes } from 'vue'
import { cn } from '@/lib/utils'

const props = withDefaults(defineProps<{
  data: (number | null)[]
  /** Colore della linea; di default il primo colore della palette */
  color?: string
  type?: 'area' | 'line' | 'bar'
  height?: number
  class?: HTMLAttributes['class']
}>(), {
  type: 'area',
  height: 48,
})

const VueApexCharts = defineAsyncComponent(() => import('vue3-apexcharts'))

const { baseOptions, palette, isDark } = useChartTheme()

const series = computed(() => [{ name: '', data: props.data }])

const options = computed<ApexOptions>(() => ({
  chart: {
    type: props.type,
    sparkline: { enabled: true },
    background: 'transparent',
    fontFamily: baseOptions.value.chart?.fontFamily,
    animations: { enabled: false },
  },
  colors: [props.color ?? palette.value[0] ?? '#257de0'],
  stroke: { width: props.type === 'bar' ? 0 : 2, curve: 'smooth' },
  fill: props.type === 'area'
    ? { type: 'gradient', gradient: { shadeIntensity: 0, opacityFrom: 0.35, opacityTo: 0.02 } }
    : { opacity: 1 },
  plotOptions: { bar: { borderRadius: 2, columnWidth: '60%' } },
  tooltip: { enabled: false },
}))

const hasData = computed(() => props.data.some(v => typeof v === 'number' && Number.isFinite(v)))
</script>

<template>
  <div data-slot="sparkline" :class="cn('w-full min-w-0', props.class)" :style="{ height: `${height}px` }">
    <ClientOnly v-if="hasData">
      <VueApexCharts
        :key="isDark ? 'dark' : 'light'"
        :type="type"
        width="100%"
        :height="height"
        :options="options"
        :series="series"
      />
    </ClientOnly>
  </div>
</template>
