<script setup lang="ts">
import type { AthleteMeasurementsResponse } from '~/types/api'
import { PlusCircle, Ruler } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AthleteSelect from '@/components/common/AthleteSelect.vue'
import LoadingState from '@/components/common/LoadingState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import { Button } from '@/components/ui/button'
import AthletesMeasurements from '~/components/athletemeasurements/AthletesMeasurements.vue'
import useToggle from '~/composables/useToggle'
import { useMeasurementsService } from '~/services/dataService'
import { useAthletesStore } from '~/stores/athletesStore'

const { state: isFormVisible, toggle: _toggle } = useToggle(false)
const selectedAthleteId = ref<number | null>(null)
const { t } = useI18n()

// Athletes — fetched once via store (cached, deduplicated)
const athletesStore = useAthletesStore()
const athletes = computed(() => athletesStore.items)

// Measurements — fetched via centralised service
const measurementsSvc = useMeasurementsService()
const measurements = computed<AthleteMeasurementsResponse[]>(() => measurementsSvc.items.value)
const loading = computed(() => measurementsSvc.loading.value)

async function refreshData() {
  await measurementsSvc.fetch()
}

// When athlete changes, optional UI-only side effects can go here
watch(selectedAthleteId, () => {
  // isFormVisible.value = false // uncomment if needed
})

onMounted(async () => {
  await Promise.all([
    athletesStore.initialize(),
    refreshData(),
  ])
  // Auto-select first athlete
  if (athletes.value.length > 0 && selectedAthleteId.value === null) {
    selectedAthleteId.value = athletes.value[0]?.id ?? null
  }
})
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="Ruler" :title="t('measurements.pageTitle')" :description="t('measurements.analysis.description')">
      <template #actions>
        <AthleteSelect v-model="selectedAthleteId" :athletes="athletes" :all-label="t('measurements.filterAll')" />
        <Button
          :variant="isFormVisible ? 'secondary' : 'default'"
          size="sm"
          class="h-9 w-full sm:w-auto"
          @click="isFormVisible = !isFormVisible"
        >
          <PlusCircle class="h-4 w-4 mr-2" />
          {{ isFormVisible ? t('common.cancel') : t('measurements.newMeasurement') }}
        </Button>
      </template>
    </PageHeader>

    <LoadingState v-if="loading && measurements.length === 0" class="py-20" />
    <AthletesMeasurements
      v-else
      v-model:show-form="isFormVisible"
      :selected-athlete-id="selectedAthleteId"
      :athletes="athletes"
      :measurements="measurements"
      :loading="loading"
      @refresh="refreshData"
    />
  </div>
</template>
