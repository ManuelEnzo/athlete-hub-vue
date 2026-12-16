<script setup lang="ts">
import { Activity, User } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AthleteDetail from '@/components/athelete/AthleteDetail.vue'
import AthleteSelect from '@/components/common/AthleteSelect.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import { useAthletesStore } from '~/stores/athletesStore'

const { t } = useI18n()
const athletesStore = useAthletesStore()

// Local UI state only — data lives in the store
const selectedAthleteId = ref<number | null>(null)

const athletes = computed(() => athletesStore.items)
const loadingAthletes = computed(() => athletesStore.loading)

onMounted(async () => {
  await athletesStore.initialize()
  // Auto-select first athlete after load
  if (athletes.value.length > 0 && selectedAthleteId.value === null) {
    selectedAthleteId.value = athletes.value[0]?.id ?? null
  }
})
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="Activity" :title="t('athlete.visualizer')" :description="t('athlete.visualizerDescription')">
      <template #actions>
        <AthleteSelect v-model="selectedAthleteId" :athletes="athletes" :loading="loadingAthletes" />
      </template>
    </PageHeader>

    <AthleteDetail v-if="selectedAthleteId" :athlete-id="selectedAthleteId" />
    <EmptyState
      v-else-if="!loadingAthletes"
      :icon="User"
      class="py-24"
      :title="t('measurements.validation.selectAthlete')"
      :description="t('athlete.selectPrompt')"
    />
  </div>
</template>
