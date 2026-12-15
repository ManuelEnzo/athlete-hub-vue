import type { IndicatorStatus, MonitoringConfig, Result, StatusReason } from '~/types/api'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import api from '~/api/client'

// Cache a livello di modulo: la configurazione si scarica una sola volta per sessione.
const config = ref<MonitoringConfig | null>(null)
let loadPromise: Promise<void> | null = null

function loadConfig(): Promise<void> {
  if (config.value || loadPromise)
    return loadPromise ?? Promise.resolve()

  loadPromise = api.get<Result<MonitoringConfig>>('/Monitoring/config')
    .then((res) => {
      config.value = res.data?.value ?? null
    })
    .catch(() => {
      // Nessun fallback: senza configurazione la legenda non mostra numeri.
      config.value = null
    })
    .finally(() => {
      // Se il caricamento è fallito si può ritentare alla prossima richiesta.
      if (!config.value)
        loadPromise = null
    })
  return loadPromise
}

// Classi esistenti (good/warning/danger/neutral) usate nei badge della dashboard.
const STATUS_CLASSES: Record<IndicatorStatus, string> = {
  Green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  Yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400',
  Red: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  Grey: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
}

function round2(n: number | null | undefined): string {
  return n == null ? '' : String(Math.round(n * 100) / 100)
}

export function useMonitoring() {
  const { t, te } = useI18n()

  if (import.meta.client)
    loadConfig()

  function statusClass(s: IndicatorStatus | null | undefined): string {
    return STATUS_CLASSES[s ?? 'Grey'] ?? STATUS_CLASSES.Grey
  }

  function statusLabel(s: IndicatorStatus | null | undefined): string {
    return t(`monitoring.status.${s ?? 'Grey'}`)
  }

  function reasonText(r: StatusReason): string {
    // Solo codici (es. payload AI senza valori): testo breve senza numeri
    const shortKey = `monitoring.reasonsShort.${r.code}`
    // Se manca uno dei due numeri: testo breve, senza "()" vuoti
    if ((r.value == null || r.threshold == null) && te(shortKey))
      return t(shortKey)
    const key = `monitoring.reasons.${r.code}`
    if (!te(key))
      return r.code
    return t(key, { value: round2(r.value), threshold: round2(r.threshold) })
  }

  // ACWR nullo = non calcolabile: "n/d" / "n/a" per lingua, non 0.
  // Il DTO della dashboard non ha null: ACWR non calcolabile = 0 con carico Grey.
  function formatAcwr(v: number | null | undefined, status?: IndicatorStatus): string {
    if (v == null || (status === 'Grey' && v === 0))
      return t('monitoring.notAvailable')
    return v.toFixed(2)
  }

  return { config, statusClass, statusLabel, reasonText, formatAcwr }
}
