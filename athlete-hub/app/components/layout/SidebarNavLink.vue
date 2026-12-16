<script setup lang="ts">
import type { SidebarMenuButtonVariants } from '~/components/ui/sidebar'
import type { NavLink } from '~/types/nav'
import { useI18n } from 'vue-i18n'
import { useSidebar } from '~/components/ui/sidebar'

withDefaults(defineProps<{
  item: NavLink
  size?: SidebarMenuButtonVariants['size']
}>(), {
  size: 'default',
})

const { t } = useI18n()
const { setOpenMobile } = useSidebar()
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <SidebarMenuButton
        v-if="item.disabled"
        :tooltip="t('nav.disabledTooltip', { title: t(item.title) })"
        :size="size"
        disabled
        aria-disabled="true"
        class="cursor-not-allowed opacity-50"
      >
        <Icon :name="item.icon || ''" />
        <span>{{ t(item.title) }}</span>
        <span class="ml-auto rounded-md border px-1.5 py-0.5 text-[10px] uppercase leading-none text-muted-foreground">
          {{ t('nav.notEnabled') }}
        </span>
      </SidebarMenuButton>
      <SidebarMenuButton v-else as-child :tooltip="t(item.title)" :size="size" :data-active="item.link === $route.path">
        <NuxtLink :to="item.link" @click="setOpenMobile(false)">
          <Icon :name="item.icon || ''" />
          <span>{{ t(item.title) }}</span>
          <span v-if="item.new" class="rounded-md bg-[#adfa1d] px-1.5 py-0.5 text-xs text-black leading-none no-underline group-hover:no-underline">
            {{ t('nav.new') }}
          </span>
        </NuxtLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  </SidebarMenu>
</template>

<style scoped>

</style>
