<script setup lang="ts">
import { PlusCircle, Users } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import AthleteManagement from '~/components/athmanagement/AthleteManagement.vue'
import PageHeader from '~/components/common/PageHeader.vue'
import useToggle from '~/composables/useToggle'

const { t } = useI18n()
const { state: isFormVisible, toggle } = useToggle(false)
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="Users" :title="t('athlete.pageTitle')" :description="t('athlete.pageDescription')">
      <template #actions>
        <Button
          :variant="isFormVisible ? 'outline' : 'default'"
          size="sm"
          class="gap-1.5 h-9 sm:h-8 text-xs font-medium w-full sm:w-auto"
          @click="toggle()"
        >
          <PlusCircle class="h-3.5 w-3.5" />
          {{ isFormVisible ? t('common.cancel') : t('athlete.new') }}
        </Button>
      </template>
    </PageHeader>

    <AthleteManagement v-model:show-form="isFormVisible" />
  </div>
</template>
