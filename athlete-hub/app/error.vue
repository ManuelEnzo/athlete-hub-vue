<script setup>
import { useI18n } from 'vue-i18n'

const { theme } = useAppSettings()

useHead({
  bodyAttrs: {
    class: computed(() => `color-${theme.value?.color || 'default'} theme-${theme.value?.type || 'default'}`),
  },
})

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <div class="h-svh">
    <div class="m-auto h-full w-full flex flex-col items-center justify-center gap-2">
      <h1 class="text-5xl sm:text-[7rem] font-bold leading-tight">
        404
      </h1>
      <span class="font-medium">{{ t('errorPages.notFound.title') }}</span>
      <p class="text-center text-muted-foreground">
        {{ t('errorPages.notFound.descriptionLine1') }} <br>
        {{ t('errorPages.notFound.descriptionLine2') }}
      </p>
      <div class="mt-6 flex gap-4">
        <Button variant="outline" @click="router.back()">
          {{ t('common.back') }}
        </Button>
        <Button @click="router.push('/')">
          {{ t('errorPages.backHome') }}
        </Button>
      </div>
    </div>
  </div>
</template>

<style scoped>

</style>
