<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import EventTimeline from '@/components/EventTimeline.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import TaskStageRail from '@/components/TaskStageRail.vue'
import TokenUsagePanel from '@/components/TokenUsagePanel.vue'
import { useLocalTasks } from '@/composables/useLocalTasks'
import { useTaskWorkspace } from '@/composables/useTaskWorkspace'
import { useToast } from '@/composables/useToast'
import { compactTaskId, formatDate, formatFullDate } from '@/utils/format'
import { getCreationMode } from '@/utils/taskModes'

const route = useRoute()
const router = useRouter()
const { records } = useLocalTasks()
const { pushToast } = useToast()

const taskId = computed(() => String(route.params.taskId || ''))
const {
  task,
  usage,
  events,
  loading,
  notFound,
  errorMessage,
  streamState,
  actionLoading,
  canResume,
  canForceReplan,
  canCancel,
  start,
  refresh,
  resume,
  cancel,
} = useTaskWorkspace(taskId)

const localRecord = computed(() =>
  records.value.find((item) => item.task_id === taskId.value),
)
const mode = computed(() =>
  getCreationMode(localRecord.value?.mode || 'free'),
)
const taskQuery = computed(
  () => task.value?.query || localRecord.value?.query || '',
)
const copied = ref(false)

const streamLabel = computed(() => {
  if (task.value && ['completed', 'failed', 'cancelled'].includes(task.value.status)) {
    return streamState.value === 'live' ? '正在回放' : '记录已归档'
  }
  return {
    idle: '尚未连接',
    connecting: '正在连接',
    live: '实时同步',
    closed: '等待重连',
    error: '连接异常',
  }[streamState.value]
})

async function copyResult(): Promise<void> {
  const text = task.value?.final_answer
  if (!text) {
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    pushToast('结果已复制到剪贴板。', 'success')
    window.setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    pushToast('浏览器未允许访问剪贴板，请手动选择文本复制。', 'error')
  }
}

async function performResume(forceReplan = false): Promise<void> {
  await resume(forceReplan)
}

async function performCancel(): Promise<void> {
  await cancel()
}

onMounted(() => {
  void start()
})
</script>

<template>
  <div class="page page--task">
    <div class="task-breadcrumb">
      <button class="text-button" type="button" @click="router.push('/tasks')">
        <AppIcon name="arrowLeft" :size="16" />
        返回任务手稿
      </button>
      <span>/</span>
      <code>{{ compactTaskId(taskId) }}</code>
    </div>

    <div v-if="loading" class="panel loading-panel">
      <span class="spinner spinner--large"></span>
      <h2>正在翻开这份手稿</h2>
      <p>读取任务状态、事件流与 Token 账本…</p>
    </div>

    <section v-else-if="notFound" class="empty-state panel">
      <span class="empty-state__seal">空</span>
      <h2>没有找到这份任务</h2>
      <p>{{ errorMessage || '任务不存在，或当前访问令牌没有权限。' }}</p>
      <button class="button button--secondary" type="button" @click="refresh">
        <AppIcon name="refresh" :size="17" />
        重新读取
      </button>
    </section>

    <template v-else-if="task">
      <header class="task-header">
        <div class="task-header__main">
          <div class="task-header__kicker">
            <span class="task-mode-seal">{{ mode.index }}</span>
            <div>
              <p class="eyebrow">{{ mode.title }} · Task workspace</p>
              <div class="task-title-line">
                <h1>{{ taskQuery ? `${mode.title}任务` : '创作任务' }}</h1>
                <StatusBadge :status="task.status" />
                <span v-if="task.degraded" class="degraded-tag">降级结果</span>
              </div>
            </div>
          </div>
          <p class="task-query-preview">
            {{ taskQuery }}
          </p>
        </div>

        <div class="task-actions">
          <button
            class="button button--secondary button--small"
            type="button"
            :disabled="actionLoading !== null"
            @click="refresh"
          >
            <AppIcon name="refresh" :size="16" />
            刷新
          </button>
          <button
            v-if="canResume"
            class="button button--primary button--small"
            type="button"
            :disabled="actionLoading !== null"
            @click="performResume(false)"
          >
            <span v-if="actionLoading === 'resume'" class="spinner"></span>
            <AppIcon v-else name="activity" :size="16" />
            {{ actionLoading === 'resume' ? '提交中…' : '继续执行' }}
          </button>
          <button
            v-if="canForceReplan"
            class="button button--secondary button--small"
            type="button"
            :disabled="actionLoading !== null"
            @click="performResume(true)"
          >
            <span v-if="actionLoading === 'force'" class="spinner spinner--dark"></span>
            <AppIcon v-else name="refresh" :size="16" />
            {{ actionLoading === 'force' ? '提交中…' : '强制重规划' }}
          </button>
          <button
            v-if="canCancel"
            class="button button--danger-quiet button--small"
            type="button"
            :disabled="actionLoading !== null"
            @click="performCancel"
          >
            <span v-if="actionLoading === 'cancel'" class="spinner spinner--dark"></span>
            <AppIcon v-else name="stop" :size="16" />
            {{ actionLoading === 'cancel' ? '正在提交…' : '取消任务' }}
          </button>
        </div>
      </header>

      <div v-if="errorMessage" class="inline-alert inline-alert--warning">
        <AppIcon name="alert" :size="18" />
        <span>{{ errorMessage }}</span>
      </div>

      <TaskStageRail :task="task" :events="events" />

      <div class="task-layout">
        <main class="task-main">
          <section class="panel result-panel">
            <div class="panel__heading result-panel__heading">
              <div>
                <p class="eyebrow">Final manuscript</p>
                <h2>创作结果</h2>
              </div>
              <button
                v-if="task.final_answer"
                class="button button--secondary button--small"
                type="button"
                @click="copyResult"
              >
                <AppIcon :name="copied ? 'check' : 'copy'" :size="15" />
                {{ copied ? '已复制' : '复制全文' }}
              </button>
            </div>

            <div v-if="task.final_answer" class="answer-paper">
              <pre>{{ task.final_answer }}</pre>
            </div>

            <div
              v-else-if="['pending', 'running', 'awaiting'].includes(task.status)"
              class="working-state"
            >
              <div class="writing-orbit">
                <span></span>
                <span></span>
                <span></span>
                <AppIcon name="pen" :size="25" />
              </div>
              <h3>
                {{
                  task.status === 'awaiting'
                    ? '任务正在等待下一步处理'
                    : '多智能体正在推演和书写'
                }}
              </h3>
              <p>
                当前已完成 {{ task.next_subtask_index }} 个子任务，评审轮次为第
                {{ Math.max(1, task.attempt) }} 轮。最终结果写入后会显示在这里。
              </p>
            </div>

            <div v-else class="working-state working-state--muted">
              <div class="writing-orbit writing-orbit--stopped">
                <AppIcon name="file" :size="25" />
              </div>
              <h3>本次任务没有生成最终正文</h3>
              <p>
                {{
                  task.error === 'retry_budget_exhausted'
                    ? '评审意见在重试预算内仍未全部解决，可查看问题后重新规划。'
                    : '请查看事件记录，必要时从上次检查点继续执行。'
                }}
              </p>
            </div>

            <div v-if="task.issues.length" class="issues-block">
              <div class="issues-block__heading">
                <AppIcon name="alert" :size="17" />
                <strong>仍需处理的问题</strong>
                <span>{{ task.issues.length }} 项</span>
              </div>
              <ul class="issue-list issue-list--large">
                <li v-for="issue in task.issues" :key="issue">{{ issue }}</li>
              </ul>
            </div>
          </section>

          <section class="panel timeline-panel">
            <div class="panel__heading">
              <div>
                <p class="eyebrow">Execution trace</p>
                <h2>执行时间线</h2>
              </div>
              <span class="stream-pill" :class="`stream-pill--${streamState}`">
                <span></span>
                {{ streamLabel }}
              </span>
            </div>
            <EventTimeline :events="events" />
          </section>
        </main>

        <aside class="task-aside">
          <TokenUsagePanel
            :usage="usage"
            :running="['pending', 'running', 'awaiting'].includes(task.status)"
          />

          <section class="panel details-panel">
            <div class="panel__heading">
              <div>
                <p class="eyebrow">Task metadata</p>
                <h2>任务信息</h2>
              </div>
              <AppIcon class="panel__plain-icon" name="file" :size="19" />
            </div>
            <dl class="detail-list">
              <div>
                <dt>任务编号</dt>
                <dd class="mono">{{ task.task_id }}</dd>
              </div>
              <div>
                <dt>会话标识</dt>
                <dd>{{ task.session_key }}</dd>
              </div>
              <div>
                <dt>当前轮次</dt>
                <dd>第 {{ Math.max(1, task.attempt) }} 轮</dd>
              </div>
              <div>
                <dt>子任务游标</dt>
                <dd>{{ task.next_subtask_index }}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd :title="formatFullDate(task.created_at)">
                  {{ formatDate(task.created_at) }}
                </dd>
              </div>
              <div>
                <dt>最近更新</dt>
                <dd :title="formatFullDate(task.updated_at)">
                  {{ formatDate(task.updated_at) }}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </template>
  </div>
</template>
