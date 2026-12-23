import {
  computed,
  onBeforeUnmount,
  ref,
  watch,
  type Ref,
} from 'vue'

import {
  ApiError,
  cancelTask,
  getTask,
  getTaskUsage,
  resumeTask,
} from '@/services/api'
import { streamTaskEvents } from '@/services/sse'
import type {
  StreamEvent,
  TaskView,
  TokenUsageSnapshot,
} from '@/types/api'
import { isTerminalStatus } from '@/utils/events'
import { useAuth } from './useAuth'
import { useLocalTasks } from './useLocalTasks'
import { useToast } from './useToast'

export type StreamState =
  | 'idle'
  | 'connecting'
  | 'live'
  | 'closed'
  | 'error'

export function useTaskWorkspace(taskId: Ref<string>) {
  const { activeToken } = useAuth()
  const { upsertFromTask, patchStoredStatus } = useLocalTasks()
  const { pushToast } = useToast()

  const task = ref<TaskView | null>(null)
  const usage = ref<TokenUsageSnapshot | null>(null)
  const events = ref<StreamEvent[]>([])
  const loading = ref(true)
  const notFound = ref(false)
  const errorMessage = ref('')
  const streamState = ref<StreamState>('idle')
  const actionLoading = ref<'resume' | 'force' | 'cancel' | null>(null)

  let streamController: AbortController | null = null
  let pollTimer: number | null = null
  let reconnectTimer: number | null = null
  let lastEventId: string | null = null
  let disposed = false
  const seenEventIds = new Set<string>()

  const terminal = computed(() => isTerminalStatus(task.value?.status))
  const canResume = computed(
    () =>
      Boolean(task.value) &&
      ['failed', 'pending', 'awaiting'].includes(
        task.value?.status || '',
      ),
  )
  const canForceReplan = computed(
    () =>
      Boolean(task.value) &&
      ['failed', 'cancelled'].includes(task.value?.status || ''),
  )
  const canCancel = computed(
    () =>
      Boolean(task.value) &&
      ['pending', 'running', 'awaiting'].includes(
        task.value?.status || '',
      ),
  )

  function applyTask(next: TaskView): void {
    task.value = next
    upsertFromTask(next)
  }

  async function loadTask(showLoading = false): Promise<void> {
    if (showLoading) {
      loading.value = true
    }
    try {
      const next = await getTask(taskId.value, activeToken.value)
      applyTask(next)
      notFound.value = false
      errorMessage.value = ''
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        notFound.value = true
        errorMessage.value = '任务不存在，或当前令牌没有访问权限。'
      } else {
        errorMessage.value =
          error instanceof Error ? error.message : '读取任务失败。'
      }
    } finally {
      loading.value = false
    }
  }

  async function loadUsage(): Promise<void> {
    try {
      usage.value = await getTaskUsage(taskId.value, activeToken.value)
    } catch {
      // Token 报表在任务首次结束前可能尚无持久化文件；不阻断任务主界面。
    }
  }

  function clearTimer(timer: number | null): null {
    if (timer !== null) {
      window.clearTimeout(timer)
    }
    return null
  }

  function scheduleReconnect(delay = 1800): void {
    reconnectTimer = clearTimer(reconnectTimer)
    if (disposed || terminal.value) {
      return
    }
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null
      void connectStream()
    }, delay)
  }

  async function connectStream(): Promise<void> {
    streamController?.abort()
    reconnectTimer = clearTimer(reconnectTimer)
    const controller = new AbortController()
    streamController = controller
    streamState.value = 'connecting'
    let receivedDone = false

    try {
      await streamTaskEvents({
        taskId: taskId.value,
        token: activeToken.value,
        lastEventId,
        signal: controller.signal,
        onOpen: () => {
          streamState.value = 'live'
        },
        onEvent: (event) => {
          if (event.id) {
            if (seenEventIds.has(event.id)) {
              return
            }
            seenEventIds.add(event.id)
            lastEventId = event.id
          }
          events.value = [...events.value, event]
        },
        onDone: () => {
          receivedDone = true
          streamState.value = 'closed'
          void loadTask()
          void loadUsage()
        },
      })

      if (controller.signal.aborted || disposed) {
        return
      }
      if (!receivedDone) {
        streamState.value = 'closed'
        scheduleReconnect()
      }
    } catch (error) {
      if (controller.signal.aborted || disposed) {
        return
      }
      if (error instanceof DOMException && error.name === 'AbortError') {
        return
      }
      if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
        streamState.value = 'error'
        errorMessage.value =
          error.status === 401
            ? '访问令牌无效或已失效。'
            : error.status === 404
              ? '任务不存在，或当前令牌没有访问权限。'
              : '当前令牌无权读取任务事件。'
        return
      }
      streamState.value = 'error'
      scheduleReconnect(3000)
    }
  }

  function startPolling(): void {
    if (pollTimer !== null) {
      window.clearInterval(pollTimer)
    }
    pollTimer = window.setInterval(async () => {
      if (terminal.value || disposed) {
        if (pollTimer !== null) {
          window.clearInterval(pollTimer)
          pollTimer = null
        }
        return
      }
      await loadTask()
      if (terminal.value) {
        await loadUsage()
      }
    }, 1800)
  }

  async function refresh(): Promise<void> {
    await Promise.all([loadTask(), loadUsage()])
    if (streamState.value === 'error' || streamState.value === 'closed') {
      void connectStream()
    }
  }

  async function resume(forceReplan = false): Promise<void> {
    actionLoading.value = forceReplan ? 'force' : 'resume'
    try {
      const next = await resumeTask(
        taskId.value,
        { force_replan: forceReplan },
        activeToken.value,
      )
      applyTask(next)
      pushToast(
        forceReplan ? '已提交强制重规划请求。' : '已提交续跑请求。',
        'success',
      )
      void connectStream()
      startPolling()
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : '任务操作失败。',
        'error',
      )
    } finally {
      actionLoading.value = null
    }
  }

  async function cancel(): Promise<void> {
    actionLoading.value = 'cancel'
    try {
      const result = await cancelTask(taskId.value, activeToken.value)
      patchStoredStatus(taskId.value, result.status)
      pushToast(
        result.changed
          ? '取消请求已提交，将在下一个安全检查点生效。'
          : '任务当前已不可取消。',
        result.changed ? 'success' : 'info',
      )
      await loadTask()
    } catch (error) {
      pushToast(
        error instanceof Error ? error.message : '取消任务失败。',
        'error',
      )
    } finally {
      actionLoading.value = null
    }
  }

  function resetState(): void {
    streamController?.abort()
    streamController = null
    if (pollTimer !== null) {
      window.clearInterval(pollTimer)
      pollTimer = null
    }
    reconnectTimer = clearTimer(reconnectTimer)
    task.value = null
    usage.value = null
    events.value = []
    loading.value = true
    notFound.value = false
    errorMessage.value = ''
    streamState.value = 'idle'
    lastEventId = null
    seenEventIds.clear()
  }

  async function start(): Promise<void> {
    resetState()
    disposed = false
    await loadTask(true)
    if (!notFound.value) {
      void Promise.all([loadUsage(), connectStream()])
      startPolling()
    }
  }

  watch(taskId, () => {
    void start()
  })

  onBeforeUnmount(() => {
    disposed = true
    streamController?.abort()
    streamController = null
    if (pollTimer !== null) {
      window.clearInterval(pollTimer)
      pollTimer = null
    }
    reconnectTimer = clearTimer(reconnectTimer)
  })

  return {
    task,
    usage,
    events,
    loading,
    notFound,
    errorMessage,
    streamState,
    actionLoading,
    terminal,
    canResume,
    canForceReplan,
    canCancel,
    start,
    refresh,
    resume,
    cancel,
  }
}
