<script setup lang="ts">
import { HeartPulse, User } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AthleteSelect from '@/components/common/AthleteSelect.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import InjuryManagement from '@/components/injury/InjuryManagement.vue'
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
    <PageHeader :icon="HeartPulse" :title="t('injuries.management_title')" :description="t('injuries.pageDescription')">
      <template #actions>
        <AthleteSelect v-model="selectedAthleteId" :athletes="athletes" :loading="loadingAthletes" />
      </template>
    </PageHeader>

    <InjuryManagement v-if="selectedAthleteId" :athlete-id="selectedAthleteId" />
    <EmptyState
      v-else-if="!loadingAthletes"
      :icon="User"
      class="py-24"
      :title="t('measurements.validation.selectAthlete')"
      :description="t('injuries.selectAthleteInstruction')"
    />
  </div>
</template>
