<script setup lang="ts">
import { useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import { useAuth } from '@/composables/useAuth'
import { useLocalTasks } from '@/composables/useLocalTasks'
import { API_DISPLAY_URL } from '@/services/api'

defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
}>()

const router = useRouter()
const { mode, clearAuth } = useAuth()
const { activeCount } = useLocalTasks()

function switchIdentity(): void {
  clearAuth()
  emit('close')
  void router.push('/')
}
</script>

<template>
  <aside class="sidebar" :class="{ 'sidebar--open': open }">
    <div class="sidebar__head">
      <RouterLink class="brand-lockup brand-lockup--light" to="/" @click="emit('close')">
        <span class="brand-seal">墨</span>
        <span>
          <strong>墨舟</strong>
          <small>AI NOVEL STUDIO</small>
        </span>
      </RouterLink>
      <button
        class="icon-button icon-button--sidebar sidebar__mobile-close"
        type="button"
        aria-label="关闭导航"
        @click="emit('close')"
      >
        <AppIcon name="x" />
      </button>
    </div>

    <nav class="sidebar__nav" aria-label="主导航">
      <p class="sidebar__label">创作空间</p>
      <RouterLink class="nav-link" to="/" exact-active-class="nav-link--active" @click="emit('close')">
        <AppIcon name="pen" :size="19" />
        <span>创作台</span>
        <span class="nav-link__mark">NEW</span>
      </RouterLink>
      <RouterLink class="nav-link" to="/tasks" active-class="nav-link--active" @click="emit('close')">
        <AppIcon name="tasks" :size="19" />
        <span>任务手稿</span>
        <span v-if="activeCount" class="nav-link__count">{{ activeCount }}</span>
      </RouterLink>

      <p class="sidebar__label sidebar__label--spaced">正在生长</p>
      <div class="nav-link nav-link--future">
        <AppIcon name="book" :size="19" />
        <span>小说项目</span>
        <span class="nav-link__soon">规划中</span>
      </div>
      <div class="nav-link nav-link--future">
        <AppIcon name="file" :size="19" />
        <span>卷章正文</span>
        <span class="nav-link__soon">规划中</span>
      </div>
      <div class="nav-link nav-link--future">
        <AppIcon name="layers" :size="19" />
        <span>作品知识库</span>
        <span class="nav-link__soon">规划中</span>
      </div>
    </nav>

    <div class="sidebar__foot">
      <div class="sidebar-status">
        <span class="endpoint-dot"></span>
        <div>
          <small>服务连接</small>
          <strong>{{ API_DISPLAY_URL }}</strong>
        </div>
      </div>
      <div class="sidebar-identity">
        <span class="sidebar-identity__avatar">{{ mode === 'token' ? '令' : '本' }}</span>
        <div>
          <strong>{{ mode === 'token' ? '令牌会话' : '本地模式' }}</strong>
          <small>{{ mode === 'token' ? '当前标签页有效' : '免鉴权访问' }}</small>
        </div>
        <button
          class="icon-button icon-button--sidebar"
          type="button"
          title="切换访问令牌"
          aria-label="切换访问令牌"
          @click="switchIdentity"
        >
          <AppIcon name="logout" :size="18" />
        </button>
      </div>
    </div>
  </aside>
</template>
