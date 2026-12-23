import { computed, ref } from 'vue'

const TOKEN_KEY = 'ai-novel.session-token'
const MODE_KEY = 'ai-novel.auth-mode'

export type AuthMode = 'token' | 'anonymous' | null

function readMode(): AuthMode {
  if (typeof window === 'undefined') {
    return null
  }
  const value = window.localStorage.getItem(MODE_KEY)
  return value === 'token' || value === 'anonymous' ? value : null
}

function readToken(): string {
  if (typeof window === 'undefined') {
    return ''
  }
  return window.sessionStorage.getItem(TOKEN_KEY) || ''
}

const mode = ref<AuthMode>(readMode())
const token = ref(readToken())

const authenticated = computed(() => {
  if (mode.value === 'anonymous') {
    return true
  }
  return mode.value === 'token' && Boolean(token.value)
})

const activeToken = computed(() =>
  mode.value === 'token' ? token.value || null : null,
)

function enterWithToken(value: string): void {
  const normalized = value.trim()
  if (!normalized) {
    throw new Error('请输入访问令牌。')
  }
  token.value = normalized
  mode.value = 'token'
  window.sessionStorage.setItem(TOKEN_KEY, normalized)
  window.localStorage.setItem(MODE_KEY, 'token')
}

function enterLocally(): void {
  token.value = ''
  mode.value = 'anonymous'
  window.sessionStorage.removeItem(TOKEN_KEY)
  window.localStorage.setItem(MODE_KEY, 'anonymous')
}

function clearAuth(): void {
  token.value = ''
  mode.value = null
  window.sessionStorage.removeItem(TOKEN_KEY)
  window.localStorage.removeItem(MODE_KEY)
}

export function useAuth() {
  return {
    mode,
    token,
    activeToken,
    authenticated,
    enterWithToken,
    enterLocally,
    clearAuth,
  }
}
