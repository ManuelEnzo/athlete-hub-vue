<script lang="ts" setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
</script>

<template>
  <div class="flex flex-col gap-6">
    <form>
      <FieldGroup>
        <div class="flex flex-col items-center gap-1 text-center">
          <h1 class="text-2xl font-bold">
            {{ t('authPages.otp.title') }}
          </h1>
          <p class="text-muted-foreground text-sm text-balance">
            {{ t('authPages.otp.subtitle') }}
          </p>
        </div>
        <Field>
          <FieldLabel html-for="otp" class="sr-only">
            {{ t('authPages.otp.codeLabel') }}
          </FieldLabel>
          <PinInput id="otp" class="justify-center">
            <PinInputGroup class="gap-1 *:data-[slot=pin-input-slot]:rounded-md *:data-[slot=pin-input-slot]:border">
              <template v-for="(id, index) in 6" :key="id">
                <PinInputSlot :index="index" />
                <template v-if="index !== 5">
                  <PinInputSeparator />
                </template>
              </template>
            </PinInputGroup>
          </PinInput>
          <FieldDescription class="text-center">
            {{ t('authPages.otp.hint') }}
          </FieldDescription>
        </Field>
        <Button type="submit">
          {{ t('authPages.otp.verify') }}
        </Button>
        <FieldDescription class="text-center">
          {{ t('authPages.otp.noCode') }} <a href="#">{{ t('authPages.otp.resend') }}</a>
        </FieldDescription>
      </FieldGroup>
    </form>
  </div>
</template>

<style>

</style>
