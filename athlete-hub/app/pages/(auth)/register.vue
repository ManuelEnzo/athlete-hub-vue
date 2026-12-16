<script setup lang="ts">
import { useI18n } from 'vue-i18n'

definePageMeta({
  layout: 'blank',
  auth: false,
  guestOnly: true,
})

const { t } = useI18n()
</script>

<template>
  <LayoutAuth>
    <div class="grid mx-auto max-w-sm gap-6">
      <div class="flex flex-col text-center space-y-2">
        <h1 class="text-2xl font-semibold tracking-tight">
          {{ t('authPages.register.title') }}
        </h1>
        <p class="text-sm text-muted-foreground">
          {{ t('authPages.register.subtitle') }}
        </p>
      </div>
      <AuthSignUp />
      <p class="text-center text-sm text-muted-foreground">
        {{ t('auth.login.alreadyHaveAccount') }}
        <NuxtLink
          to="/login"
          class="underline underline-offset-4 hover:text-primary"
        >
          {{ t('authPages.register.login') }}
        </NuxtLink>
      </p>
      <p class="px-8 text-center text-sm text-muted-foreground">
        {{ t('authPages.register.agreePrefix') }}
        <a
          href="/terms"
          class="underline underline-offset-4 hover:text-primary"
        >
          {{ t('authPages.register.termsOfService') }}
        </a>
        {{ t('authPages.register.and') }}
        <a
          href="/privacy"
          class="underline underline-offset-4 hover:text-primary"
        >
          {{ t('authPages.register.privacyPolicy') }}
        </a>
        .
      </p>
    </div>
  </LayoutAuth>
</template>

<style scoped>

</style>
