<script setup lang="ts">
import { CalendarDays } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import PageHeader from '~/components/common/PageHeader.vue'

const { t } = useI18n()
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="CalendarDays" :title="t('calendar.title')" :description="t('calendar.description')" />
    <AgendaCalendar />
  </div>
</template>
