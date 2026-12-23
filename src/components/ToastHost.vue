<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import { useToast } from '@/composables/useToast'

const { toasts, dismissToast } = useToast()
</script>

<template>
  <div class="toast-host" aria-live="polite" aria-atomic="true">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="`toast--${toast.tone}`"
      >
        <span class="toast__icon">
          <AppIcon
            :name="
              toast.tone === 'success'
                ? 'check'
                : toast.tone === 'error'
                  ? 'alert'
                  : 'sparkles'
            "
            :size="17"
          />
        </span>
        <span>{{ toast.message }}</span>
        <button
          class="icon-button icon-button--ghost toast__close"
          type="button"
          aria-label="关闭提示"
          @click="dismissToast(toast.id)"
        >
          <AppIcon name="x" :size="15" />
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
