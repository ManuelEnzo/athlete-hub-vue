<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSidebar } from '~/components/ui/sidebar'
import { useAuthStore } from '~/stores/auth'

const props = defineProps<{
  user: {
    name: string
    email: string
    avatar: string
  }
}>()

const { t } = useI18n()
const { isMobile, setOpenMobile } = useSidebar()
const showModalTheme = ref(false)
/**
 * Apre il client mail predefinito per inviare un feedback.
 * Soluzione rapida per MVP senza necessità di backend dedicato.
 */
function openFeedback() {
  const subject = encodeURIComponent(`Feedback Athlete-Hub - Coach ${props.user.name}`)
  const body = encodeURIComponent('Ciao, vorrei suggerire questa funzionalità...')
  window.location.href = `mailto:tua-email@esempio.com?subject=${subject}&body=${body}`
}
/**
 * Gestione Logout: chiamiamo lo store solo al momento del click.
 * Questo previene l'errore "no active Pinia" durante il rendering iniziale.
 */
async function handleLogout() {
  const authStore = useAuthStore() // Inizializzazione lazy dello store
  console.warn('COMPONENTE: Click logout')

  try {
    await authStore.logout()
    // Se necessario, aggiungi un redirect o una notifica qui
  }
  catch (error) {
    console.error('Errore durante il logout:', error)
  }
}

/**
 * Helper per generare le iniziali dell'avatar
 */
function getInitials(name: string) {
  if (!name)
    return '??'
  return name.split(' ').map(n => n[0]).join('').toUpperCase()
}
</script>

<template>
  <SidebarMenu>
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <Avatar class="h-8 w-8 rounded-lg">
              <AvatarImage :src="user.avatar" :alt="user.name" />
              <AvatarFallback class="rounded-lg">
                {{ getInitials(user.name) }}
              </AvatarFallback>
            </Avatar>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-semibold">{{ user.name }}</span>
              <span class="truncate text-xs">{{ user.email }}</span>
            </div>
            <Icon name="i-lucide-chevrons-up-down" class="ml-auto size-4" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          class="min-w-56 w-[--radix-dropdown-menu-trigger-width] rounded-lg"
          :side="isMobile ? 'bottom' : 'right'"
        >
          <DropdownMenuLabel class="p-0 font-normal">
            <div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
              <Avatar class="h-8 w-8 rounded-lg">
                <AvatarImage :src="user.avatar" :alt="user.name" />
                <AvatarFallback class="rounded-lg">
                  {{ getInitials(user.name) }}
                </AvatarFallback>
              </Avatar>
              <div class="grid flex-1 text-left text-sm leading-tight">
                <span class="truncate font-semibold">{{ user.name }}</span>
                <span class="truncate text-xs">{{ user.email }}</span>
              </div>
            </div>
          </DropdownMenuLabel>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem @click="openFeedback">
              <Icon name="i-lucide-message-square" />
              {{ t('layout.footer.sendFeedback') }}
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem as-child>
              <NuxtLink to="/settings" @click="setOpenMobile(false)">
                <Icon name="i-lucide-settings" />
                {{ t('layout.footer.settings') }}
              </NuxtLink>
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuItem @click="showModalTheme = true">
            <Icon name="i-lucide-paintbrush" />
            {{ t('layout.footer.customizeTheme') }}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem class="text-danger-ink focus:text-danger-ink" @click="handleLogout">
            <Icon name="i-lucide-log-out" />
            {{ t('layout.footer.logout') }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  </SidebarMenu>

  <Dialog v-model:open="showModalTheme">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{{ t('layout.settings.customize') }}</DialogTitle>
        <DialogDescription class="text-xs text-muted-foreground">
          {{ t('layout.settings.customizeDescription') }}
        </DialogDescription>
      </DialogHeader>
      <ThemeCustomize />
    </DialogContent>
  </Dialog>
</template>
