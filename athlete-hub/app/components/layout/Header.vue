<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const route = useRoute()
const { t, te } = useI18n()

// Segmenti URL noti -> chiave i18n (nav.segments.*)
const SEGMENT_KEYS: Record<string, string> = {
  'ai-chat': 'aiChat',
  'agenda': 'agenda',
  'athletemanagement': 'athleteManagement',
  'athletemeasurements': 'athleteMeasurements',
  'athletedetails': 'athleteDetails',
  'email': 'email',
  'rpedetails': 'rpeDetails',
  'injuriesmanager': 'injuriesManager',
  'sleephistory': 'sleepHistory',
  'testmanagement': 'testManagement',
  'test-comparison': 'testComparison',
  'monitoraggio-calcoli': 'formulas',
  'settings': 'settings',
  'profile': 'profile',
  'appearance': 'appearance',
  'notifications': 'notifications',
  'display': 'display',
  'account': 'account',
  'tasks': 'tasks',
}

function segmentTitle(item: string) {
  const key = SEGMENT_KEYS[item] ? `nav.segments.${SEGMENT_KEYS[item]}` : ''
  if (key && te(key))
    return t(key)

  const str = item.replace(/-/g, ' ')
  return str
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}

const links = computed<{
  title: string
  href: string
}[]>(() => {
  if (route.fullPath === '/') {
    return [{ title: t('nav.items.home'), href: '/' }]
  }

  const segments = route.fullPath.split('/').filter(item => item !== '')

  const breadcrumbs = segments.map((item, index) => ({
    title: segmentTitle(item),
    href: `/${segments.slice(0, index + 1).join('/')}`,
  }))

  return [{ title: t('nav.items.home'), href: '/' }, ...breadcrumbs]
})
</script>

<template>
  <header class="sticky top-0 md:peer-data-[variant=inset]:top-2 z-10 h-(--header-height) flex items-center gap-4 border-b bg-background px-4 md:px-6 md:rounded-tl-xl md:rounded-tr-xl">
    <div class="w-full flex items-center gap-4 h-4">
      <SidebarTrigger />
      <Separator orientation="vertical" />
      <BaseBreadcrumbCustom :links="links" />
    </div>
    <div class="ml-auto">
      <slot />
    </div>
  </header>
</template>

<style scoped>

</style>
