<script setup lang="ts">
import type { NavGroup, NavMenu } from '~/types/nav'
import { useI18n } from 'vue-i18n'
import { navMenu } from '@/constants/menus'

const { t } = useI18n()
const { metaSymbol } = useShortcuts()

const openCommand = ref(false)
const router = useRouter()

defineShortcuts({
  Meta_K: () => openCommand.value = true,
})

const componentsNav = computed<NavGroup | undefined>(() => {
  return navMenu
    .flatMap((nav: NavMenu) => nav.items)
    // @ts-expect-error - We know that the title is unique
    .find((item: NavGroup) => item.title === 'Components')
})

function handleSelectLink(link: string) {
  router.push(link)
  openCommand.value = false
}
</script>

<template>
  <SidebarMenuButton as-child :tooltip="t('layout.search.tooltip')">
    <Button variant="outline" size="sm" class="text-xs" @click="openCommand = !openCommand">
      <Icon name="i-lucide-search" />
      <span class="font-normal group-data-[collapsible=icon]:hidden">{{ t('layout.search.label') }}</span>
      <div class="ml-auto flex items-center space-x-0.5 group-data-[collapsible=icon]:hidden">
        <Kbd>{{ metaSymbol }}</Kbd>
        <Kbd>K</Kbd>
      </div>
    </Button>
  </SidebarMenuButton>

  <CommandDialog v-model:open="openCommand">
    <CommandInput :placeholder="t('layout.search.placeholder')" />
    <CommandList>
      <CommandEmpty>{{ t('layout.search.noResults') }}</CommandEmpty>
      <CommandGroup :heading="t('layout.search.suggestions')">
        <CommandItem value="Home" @select="handleSelectLink('/')">
          {{ t('nav.items.home') }}
          <CommandShortcut>
            <Kbd>G</Kbd>
            <Kbd>H</Kbd>
          </CommandShortcut>
        </CommandItem>
        <CommandItem value="email" @select="handleSelectLink('/email')">
          {{ t('layout.search.email') }}
          <CommandShortcut>
            <Kbd>G</Kbd>
            <Kbd>E</Kbd>
          </CommandShortcut>
        </CommandItem>
      </CommandGroup>
      <CommandSeparator />
      <CommandGroup :heading="t('layout.search.components')">
        <CommandItem
          v-for="nav in componentsNav?.children"
          :key="nav.title"
          :value="nav.title"
          class="gap-2"
          @select="handleSelectLink(nav.link)"
        >
          <Icon name="i-radix-icons-circle" />
          {{ t(nav.title) }}
        </CommandItem>
      </CommandGroup>
    </CommandList>
  </CommandDialog>
</template>

<style scoped>

</style>
