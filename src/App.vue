<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import AuthGate from '@/components/AuthGate.vue'
import ToastHost from '@/components/ToastHost.vue'
import { useAuth } from '@/composables/useAuth'

const route = useRoute()
const { authenticated } = useAuth()
const sidebarOpen = ref(false)

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false
  },
)
</script>

<template>
  <AuthGate v-if="!authenticated" />

  <div v-else class="app-frame">
    <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />
    <button
      v-if="sidebarOpen"
      class="sidebar-backdrop"
      type="button"
      aria-label="关闭导航"
      @click="sidebarOpen = false"
    ></button>

    <div class="app-main">
      <header class="mobile-bar">
        <button
          class="icon-button"
          type="button"
          aria-label="打开导航"
          @click="sidebarOpen = true"
        >
          <AppIcon name="menu" />
        </button>
        <RouterLink class="mobile-brand" to="/">
          <span class="brand-seal brand-seal--small">墨</span>
          <strong>墨舟</strong>
        </RouterLink>
        <span class="mobile-bar__spacer"></span>
      </header>
      <RouterView />
    </div>
  </div>

  <ToastHost />
</template>
