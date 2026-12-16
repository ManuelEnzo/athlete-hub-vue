<script setup lang="ts">
import { ClipboardList } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import PageHeader from '~/components/common/PageHeader.vue'
import TestManagmentComp from '~/components/testmanage/TestManagmentComp.vue'

const { t } = useI18n()
</script>

<template>
  <div class="min-h-full">
    <PageHeader :icon="ClipboardList" :title="t('testManagement.pageTitle')" :description="t('testManagement.pageDescription')" />
    <TestManagmentComp />
  </div>
</template>
