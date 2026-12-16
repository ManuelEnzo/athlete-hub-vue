<script setup lang="ts">
import { Moon } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AthleteSelect from '@/components/common/AthleteSelect.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import SleepDashboard from '@/components/sleep/SleepDashboard.vue'
import { useAthletesStore } from '~/stores/athletesStore'

const { t } = useI18n()
const athletesStore = useAthletesStore()

const selectedAthleteId = ref<number | null>(null)
const athletes = computed(() => athletesStore.items)
const loadingAthletes = computed(() => athletesStore.loading)

onMounted(async () => {
  await athletesStore.initialize()
  if (athletes.value.length > 0 && selectedAthleteId.value === null) {
    selectedAthleteId.value = athletes.value[0]?.id ?? null
  }
})
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="Moon" :title="t('sleep.pageTitle')" :description="t('sleep.pageSubtitle')">
      <template #actions>
        <AthleteSelect v-model="selectedAthleteId" :athletes="athletes" :loading="loadingAthletes" />
      </template>
    </PageHeader>

    <SleepDashboard v-if="selectedAthleteId" :athlete-id="selectedAthleteId" />
    <EmptyState
      v-else-if="!loadingAthletes"
      :icon="Moon"
      class="py-24"
      :title="t('measurements.validation.selectAthlete')"
      :description="t('sleep.selectAthleteInstruction')"
    />
  </div>
</template>
