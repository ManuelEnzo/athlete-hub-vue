<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import RpeForm from '@/components/rpeinput/RpeInput.vue'

definePageMeta({
  layout: 'blank',
  auth: false,
})

const { t } = useI18n()
const route = useRoute()
const token = route.params.token as string
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-muted">
    <div class="w-full max-w-md p-6">
      <h1 class="text-2xl font-bold text-center mb-6">
        {{ t('rpeForm.title') }}
      </h1>

      <RpeForm :token="token" />
    </div>
  </div>
</template>
