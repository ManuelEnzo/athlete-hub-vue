import type { ApexOptions } from 'apexcharts'

export type ChartStatus = 'success' | 'warning' | 'caution' | 'danger' | 'critical' | 'info'

const PALETTE_SIZE = 8

let ctx: CanvasRenderingContext2D | null = null

/** Converte qualsiasi colore CSS (oklch, var risolte…) in rgba(), che ApexCharts sa manipolare. */
function toRgba(color: string): string {
  if (!color)
    return color
  if (/^#[0-9a-f]{3,8}$/i.test(color))
    return color
  ctx ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  if (!ctx)
    return color
  ctx.clearRect(0, 0, 1, 1)
  ctx.fillStyle = '#000'
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return `rgba(${r}, ${g}, ${b}, ${+((a ?? 255) / 255).toFixed(3)})`
}

function readVar(style: CSSStyleDeclaration, name: string): string {
  return toRgba(style.getPropertyValue(name).trim())
}

function isPlainObject(v: unknown): v is Record<string, any> {
  return !!v && typeof v === 'object' && !Array.isArray(v)
}

/**
 * Unione profonda delle opzioni ApexCharts: gli oggetti si fondono,
 * gli array e i valori del chiamante sostituiscono quelli di base.
 */
export function mergeChartOptions<T extends Record<string, any>>(base: T, override?: Record<string, any>): T {
  if (!override)
    return base
  const out: Record<string, any> = { ...base }
  for (const [key, value] of Object.entries(override)) {
    if (value === undefined)
      continue
    out[key] = isPlainObject(value) && isPlainObject(out[key])
      ? mergeChartOptions(out[key], value)
      : value
  }
  return out as T
}

interface ThemeSnapshot {
  palette: string[]
  status: Record<ChartStatus, string>
  text: string
  mutedText: string
  grid: string
  axis: string
  surface: string
  fontFamily: string
}

function readTheme(): ThemeSnapshot {
  const style = getComputedStyle(document.body)
  return {
    palette: Array.from({ length: PALETTE_SIZE }, (_, i) => readVar(style, `--chart-${i + 1}`)),
    status: {
      success: readVar(style, '--success'),
      warning: readVar(style, '--warning'),
      caution: readVar(style, '--caution'),
      danger: readVar(style, '--danger'),
      critical: readVar(style, '--critical'),
      info: readVar(style, '--info'),
    },
    text: readVar(style, '--foreground'),
    mutedText: readVar(style, '--muted-foreground'),
    grid: readVar(style, '--chart-grid'),
    axis: readVar(style, '--chart-axis'),
    surface: readVar(style, '--card'),
    fontFamily: style.fontFamily,
  }
}

/**
 * Colori e opzioni base dei grafici, letti dai token del tema.
 * Si ricalcola quando cambia la modalità chiaro/scuro.
 */
export function useChartTheme() {
  const colorMode = useColorMode()
  const snapshot = shallowRef<ThemeSnapshot>(readTheme())
  const isDark = computed(() => colorMode.value === 'dark')

  watch(() => colorMode.value, async () => {
    await nextTick()
    snapshot.value = readTheme()
  })

  const palette = computed(() => snapshot.value.palette)
  const status = computed(() => snapshot.value.status)
  /** Colori neutri: superficie delle card (per i distacchi tra segmenti) e asse */
  const neutral = computed(() => ({ surface: snapshot.value.surface, axis: snapshot.value.axis }))

  const baseOptions = computed<ApexOptions>(() => {
    const s = snapshot.value
    return {
      chart: {
        background: 'transparent',
        fontFamily: s.fontFamily,
        foreColor: s.mutedText,
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: true, speed: 350 },
        parentHeightOffset: 0,
      },
      theme: { mode: isDark.value ? 'dark' : 'light' },
      colors: s.palette,
      dataLabels: { enabled: false },
      stroke: { width: 2, curve: 'smooth', lineCap: 'round' },
      markers: { size: 0, strokeWidth: 2, strokeColors: 'transparent', hover: { size: 5 } },
      grid: {
        borderColor: s.grid,
        strokeDashArray: 3,
        padding: { left: 8, right: 8 },
      },
      xaxis: {
        axisBorder: { show: true, color: s.axis },
        axisTicks: { show: false },
        labels: { style: { colors: s.mutedText, fontSize: '11px' } },
      },
      yaxis: {
        labels: { style: { colors: s.mutedText, fontSize: '11px' } },
      },
      legend: {
        position: 'top',
        horizontalAlign: 'left',
        fontSize: '12px',
        labels: { colors: s.text },
        markers: { size: 5, shape: 'circle' },
        itemMargin: { horizontal: 8, vertical: 2 },
      },
      tooltip: { theme: isDark.value ? 'dark' : 'light' },
      states: { active: { filter: { type: 'none' } } },
      plotOptions: {
        bar: { borderRadius: 4, borderRadiusApplication: 'end', columnWidth: '55%' },
      },
      responsive: [{
        breakpoint: 640,
        options: {
          legend: { position: 'bottom', horizontalAlign: 'center', fontSize: '11px' },
          xaxis: { labels: { style: { fontSize: '10px' } } },
        },
      }],
    }
  })

  return { palette, status, neutral, baseOptions, isDark }
}
