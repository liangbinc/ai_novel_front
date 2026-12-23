<script setup lang="ts">
import { ref } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import { API_DISPLAY_URL } from '@/services/api'
import { useAuth } from '@/composables/useAuth'
import { useToast } from '@/composables/useToast'

const { enterWithToken, enterLocally } = useAuth()
const { pushToast } = useToast()

const token = ref('')
const revealToken = ref(false)
const errorMessage = ref('')

function submitToken(): void {
  errorMessage.value = ''
  try {
    enterWithToken(token.value)
    token.value = ''
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : '令牌无效。'
  }
}

function enterLocalMode(): void {
  enterLocally()
  pushToast('已以本地免鉴权模式进入工作台。', 'info')
}
</script>

<template>
  <main class="auth-page">
    <div class="auth-page__glow auth-page__glow--one"></div>
    <div class="auth-page__glow auth-page__glow--two"></div>

    <section class="auth-story">
      <div class="brand-lockup brand-lockup--light">
        <span class="brand-seal">墨</span>
        <span>
          <strong>墨舟</strong>
          <small>AI NOVEL STUDIO</small>
        </span>
      </div>

      <div class="auth-story__copy">
        <p class="eyebrow eyebrow--light">把故事写到下一程</p>
        <h1>让灵感落笔，<br />让长篇始终有迹可循。</h1>
        <p>
          组织上下文、拆解创作任务、追踪执行进度，并在每一轮评审后继续打磨章节。
        </p>
      </div>

      <div class="auth-story__steps">
        <div>
          <span>01</span>
          <p>提出续写、起草或检查要求</p>
        </div>
        <div>
          <span>02</span>
          <p>观察规划、执行与评审过程</p>
        </div>
        <div>
          <span>03</span>
          <p>保存结果并继续打磨下一轮</p>
        </div>
      </div>
    </section>

    <section class="auth-card-wrap">
      <form class="auth-card" @submit.prevent="submitToken">
        <div class="auth-card__icon">
          <AppIcon name="key" :size="23" />
        </div>
        <p class="eyebrow">连接创作服务</p>
        <h2>进入工作台</h2>
        <p class="auth-card__intro">
          后端启用鉴权时，请输入启动配置中的访问令牌。令牌只保存在当前标签页会话中。
        </p>

        <label class="field-label" for="access-token">访问令牌</label>
        <div class="input-with-action">
          <input
            id="access-token"
            v-model="token"
            :type="revealToken ? 'text' : 'password'"
            class="text-input"
            autocomplete="off"
            placeholder="例如：dev-token"
          />
          <button
            class="input-action"
            type="button"
            :aria-label="revealToken ? '隐藏令牌' : '显示令牌'"
            @click="revealToken = !revealToken"
          >
            <AppIcon :name="revealToken ? 'eyeOff' : 'eye'" :size="18" />
          </button>
        </div>

        <p v-if="errorMessage" class="form-error">{{ errorMessage }}</p>

        <button class="button button--primary button--full" type="submit">
          <span>进入创作台</span>
          <AppIcon name="arrowRight" :size="18" />
        </button>

        <div class="auth-divider"><span>或</span></div>

        <button
          class="button button--secondary button--full"
          type="button"
          @click="enterLocalMode"
        >
          本地免鉴权进入
        </button>
        <p class="auth-card__hint">
          仅当后端设置了 <code>API_AUTH_REQUIRED=false</code> 时可用。
        </p>

        <div class="auth-card__endpoint">
          <span class="endpoint-dot"></span>
          当前服务地址
          <code>{{ API_DISPLAY_URL }}</code>
        </div>
      </form>
    </section>
  </main>
</template>
