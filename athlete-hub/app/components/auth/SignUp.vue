<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import notifications from '@/lib/notificationService'
import { isStrongPassword } from '@/lib/passwordPolicy'
import { cn } from '@/lib/utils'
import { authApi } from '../../api/auth'
import { useAuthStore } from '../../stores/auth'

const { t } = useI18n()

// ENV FLAG (VITE_REQUIRE_INVITATION_CODE=true/false)
const isInvitationCodeRequired
  = import.meta.env.VITE_REQUIRE_INVITATION_CODE === 'true'

// State
const email = ref('')
const password = ref('')
const confirmPassword = ref('')
const code = ref('')
const isLoading = ref(false)

const authStore = useAuthStore()

// GUID validation (compatibile con ASP.NET Guid)
function isValidGuid(value: string): boolean {
  const guidRegex
    = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  return guidRegex.test(value)
}

async function onSubmit(event: Event) {
  event.preventDefault()

  // Validazione base
  if (!email.value || !password.value || !confirmPassword.value) {
    notifications.error(t('auth.errors.requiredFields'))
    return
  }

  if (password.value !== confirmPassword.value) {
    notifications.error(t('auth.errors.passwordMismatch'))
    return
  }

  // S-07: stessa policy del backend (Shared/Infrastructure/PasswordPolicy)
  if (!isStrongPassword(password.value, email.value)) {
    notifications.error(t('auth.signup.validation.weakPassword'))
    return
  }

  // Validazione codice se richiesto da ENV
  if (isInvitationCodeRequired) {
    if (!code.value) {
      notifications.error(t('auth.errors.codeRequired'))
      return
    }

    if (!isValidGuid(code.value)) {
      notifications.error(t('auth.errors.invalidCode'))
      return
    }
  }

  isLoading.value = true

  try {
    const response = await authApi.signUp({
      email: email.value,
      password: password.value,
      codeId: isInvitationCodeRequired ? code.value : null,
    })

    const result = response.data

    if (result?.value) {
      authStore.markLoggedIn()
    }

    notifications.success(t('auth.signup.success'))
    await navigateTo('/')
  }
  catch (error: any) {
    const serverMessage = error?.payload?.error?.message || error?.response?.data?.error?.message || error?.message
    notifications.error(serverMessage || t('auth.signup.networkError'))
  }
  finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div :class="cn('grid gap-6', $attrs.class ?? '')">
    <form @submit="onSubmit">
      <div class="grid gap-4">
        <!-- EMAIL -->
        <div class="grid gap-2">
          <Label for="email">
            {{ t('auth.fields.email') }}
          </Label>
          <Input
            id="email"
            v-model="email"
            placeholder="name@example.com"
            type="email"
            :disabled="isLoading"
            required
          />
        </div>

        <!-- PASSWORD -->
        <div class="grid gap-2">
          <Label for="password">
            {{ t('auth.fields.password') }}
          </Label>
          <PasswordInput
            id="password"
            v-model="password"
            :disabled="isLoading"
            required
          />
          <p
            v-if="password && !isStrongPassword(password, email)"
            class="text-xs font-medium text-destructive"
          >
            {{ t('auth.signup.validation.weakPassword') }}
          </p>
        </div>

        <!-- CONFIRM PASSWORD -->
        <div class="grid gap-2">
          <Label for="confirm-password">
            {{ t('auth.fields.confirmPassword') }}
          </Label>
          <PasswordInput
            id="confirm-password"
            v-model="confirmPassword"
            :disabled="isLoading"
            required
          />
        </div>

        <!-- INVITATION CODE (CONDIZIONALE) -->
        <div
          v-if="isInvitationCodeRequired"
          class="grid gap-2"
        >
          <Label for="code">
            {{ t('auth.fields.invitationCode') }}
          </Label>
          <Input
            id="code"
            v-model="code"
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            :disabled="isLoading"
            required
          />
        </div>

        <!-- SUBMIT -->
        <Button type="submit" :disabled="isLoading">
          <Loader2
            v-if="isLoading"
            class="mr-2 h-4 w-4 animate-spin"
          />
          {{ t('auth.signup.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
