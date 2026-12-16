<script setup lang="ts">
import type { Component } from 'vue'

defineProps<{
  title: string
  description?: string
  icon?: Component
}>()
</script>

<template>
  <!--
    Intestazione di pagina: a filo con i bordi del layout (annulla il padding
    di layouts/default.vue) e fissa sotto l'header dell'app durante lo scroll.
  -->
  <header
    data-slot="page-header"
    class="sticky top-(--header-height) z-[5] -mx-4 -mt-4 mb-4 lg:-mx-6 lg:-mt-6 lg:mb-6 border-b border-border/60 bg-background/95 backdrop-blur-sm"
  >
    <div class="px-4 lg:px-6 py-3 md:py-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div class="flex items-center gap-3 min-w-0">
        <div
          v-if="icon"
          class="flex items-center justify-center size-9 shrink-0 rounded-lg bg-primary/10 border border-primary/20"
        >
          <component :is="icon" class="size-4 text-primary" />
        </div>
        <div class="min-w-0">
          <h1 class="text-base font-semibold tracking-tight text-foreground leading-tight truncate">
            {{ title }}
          </h1>
          <p v-if="description" class="text-xs text-muted-foreground mt-0.5 line-clamp-2">
            {{ description }}
          </p>
        </div>
      </div>

      <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <slot name="actions" />
      </div>
    </div>
    <slot name="bottom" />
  </header>
</template>
