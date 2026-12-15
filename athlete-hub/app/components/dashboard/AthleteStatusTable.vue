<script setup lang="ts">
import type { StatusReason } from '~/types/api'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useMonitoring } from '~/composables/useMonitoring'
import { useDashboardStore } from '~/stores/dashboardStore'

const { t } = useI18n()
const dashboardStore = useDashboardStore()

const athletes = computed(() => dashboardStore.filteredData?.athleteStatusMatrix ?? [])

function readinessColor(value: number): string {
  if (value >= 80)
    return 'bg-green-500'
  if (value >= 60)
    return 'bg-blue-500'
  if (value >= 40)
    return 'bg-yellow-500'
  return 'bg-red-500'
}

function readinessTextColor(value: number): string {
  if (value >= 80)
    return 'text-green-700 dark:text-green-400'
  if (value >= 60)
    return 'text-blue-700 dark:text-blue-400'
  if (value >= 40)
    return 'text-yellow-700 dark:text-yellow-400'
  return 'text-red-700 dark:text-red-400'
}

// Semafori e soglie arrivano dal backend (useMonitoring)
const { config, statusClass, statusLabel, reasonText, formatAcwr } = useMonitoring()

function reasonsTitle(athlete: { reasons?: StatusReason[] }): string {
  return (athlete.reasons ?? []).map(reasonText).join('\n')
}

const sortedAthletes = computed(() => {
  return [...athletes.value].sort((a, b) => a.readiness - b.readiness)
})
</script>

<template>
  <div class="h-full flex flex-col gap-3 overflow-hidden">
    <!-- Header -->
    <div class="flex items-center justify-between shrink-0">
      <h3 class="text-base font-semibold text-foreground">
        {{ t('dashboard.widget.athleteStatus') }}
      </h3>
      <span class="text-xs text-muted-foreground">
        {{ athletes.length }} {{ t('dashboard.athletes') }}
      </span>
    </div>

    <!-- Mobile card-stack (xs/sm) -->
    <div v-if="sortedAthletes.length" class="flex-1 overflow-auto sm:hidden space-y-2">
      <div
        v-for="athlete in sortedAthletes"
        :key="`card-${athlete.name}`"
        class="bg-muted/30 rounded-lg p-3 border border-border"
      >
        <div class="flex items-center justify-between mb-2">
          <span class="font-semibold text-sm text-foreground">{{ athlete.name }}</span>
          <span
            class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
            :class="statusClass(athlete.loadStatus)"
            :title="reasonsTitle(athlete)"
          >
            {{ statusLabel(athlete.loadStatus) }}
          </span>
        </div>
        <div class="flex items-center gap-2 mb-1">
          <div class="flex-1 h-2 bg-muted rounded-full overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="readinessColor(athlete.readiness)"
              :style="{ width: `${athlete.readiness}%` }"
            />
          </div>
          <span class="text-xs font-semibold w-8 text-right shrink-0" :class="readinessTextColor(athlete.readiness)">
            {{ athlete.readiness }}%
          </span>
        </div>
        <div class="text-[11px] text-muted-foreground">
          {{ t('dashboard.table.acwr') }}: <span class="font-mono font-semibold text-foreground">{{ formatAcwr(athlete.acwr, athlete.loadStatus) }}</span>
        </div>
      </div>
    </div>

    <!-- Desktop table (sm+) -->
    <div v-if="sortedAthletes.length" class="flex-1 overflow-auto hidden sm:block">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-border">
            <th class="text-left text-xs font-medium text-muted-foreground pb-2 pr-4">
              {{ t('dashboard.table.athlete') }}
            </th>
            <th class="text-left text-xs font-medium text-muted-foreground pb-2 pr-4 w-40">
              {{ t('dashboard.table.readiness') }}
            </th>
            <th class="text-center text-xs font-medium text-muted-foreground pb-2 pr-4">
              {{ t('dashboard.table.acwr') }}
            </th>
            <th class="text-center text-xs font-medium text-muted-foreground pb-2">
              {{ t('dashboard.table.zone') }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          <tr
            v-for="athlete in sortedAthletes"
            :key="athlete.name"
            class="hover:bg-muted/30 transition-colors"
          >
            <td class="py-2.5 pr-4">
              <span class="font-medium text-foreground">{{ athlete.name }}</span>
            </td>
            <td class="py-2.5 pr-4">
              <div class="flex items-center gap-2">
                <div class="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-300"
                    :class="readinessColor(athlete.readiness)"
                    :style="{ width: `${athlete.readiness}%` }"
                  />
                </div>
                <span class="text-xs font-semibold w-8 text-right shrink-0" :class="readinessTextColor(athlete.readiness)">
                  {{ athlete.readiness }}%
                </span>
              </div>
            </td>
            <td class="py-2.5 pr-4 text-center">
              <span class="text-sm font-mono font-semibold text-foreground">
                {{ formatAcwr(athlete.acwr, athlete.loadStatus) }}
              </span>
            </td>
            <td class="py-2.5 text-center">
              <span
                class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium"
                :class="statusClass(athlete.loadStatus)"
                :title="reasonsTitle(athlete)"
              >
                {{ statusLabel(athlete.loadStatus) }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Empty -->
    <div v-else class="flex-1 flex items-center justify-center text-sm text-muted-foreground">
      {{ t('dashboard.noData') }}
    </div>

    <!-- ACWR legend: numeri dalla configurazione del backend -->
    <div class="shrink-0 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground border-t border-border pt-2">
      <span class="flex items-center gap-1">
        <span class="inline-block w-2 h-2 rounded-full bg-slate-400" />
        {{ t('dashboard.acwrZone.low') }}<template v-if="config"> (&lt;{{ config.acwrLow }})</template>
      </span>
      <span class="flex items-center gap-1">
        <span class="inline-block w-2 h-2 rounded-full bg-green-500" />
        {{ t('dashboard.acwrZone.optimal') }}<template v-if="config"> ({{ config.acwrLow }}–{{ config.acwrHigh }})</template>
      </span>
      <span class="flex items-center gap-1">
        <span class="inline-block w-2 h-2 rounded-full bg-yellow-500" />
        {{ t('dashboard.acwrZone.caution') }}<template v-if="config"> ({{ config.acwrHigh }}–{{ config.acwrDanger }})</template>
      </span>
      <span class="flex items-center gap-1">
        <span class="inline-block w-2 h-2 rounded-full bg-red-500" />
        {{ t('dashboard.acwrZone.critical') }}<template v-if="config"> (&gt;{{ config.acwrDanger }})</template>
      </span>
    </div>
  </div>
</template>
