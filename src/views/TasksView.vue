<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import TaskRecordCard from '@/components/TaskRecordCard.vue'
import { useAuth } from '@/composables/useAuth'
import { useLocalTasks } from '@/composables/useLocalTasks'
import { useToast } from '@/composables/useToast'
import { getTask, listTasks } from '@/services/api'

type FilterKey = 'all' | 'active' | 'completed' | 'issue'

const { activeToken } = useAuth()
const {
  records,
  upsertFromTask,
  upsertFromSummary,
  removeRecord,
} = useLocalTasks()
const { pushToast } = useToast()

const filter = ref<FilterKey>('all')
const search = ref('')
const importId = ref('')
const importing = ref(false)
const refreshing = ref(false)
const remoteTotal = ref<number | null>(null)
const remoteError = ref('')

const filters: Array<{ key: FilterKey; label: string }> = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'completed', label: '已完成' },
  { key: 'issue', label: '需处理' },
]

const filteredRecords = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  return records.value.filter((record) => {
    const matchesFilter =
      filter.value === 'all' ||
      (filter.value === 'active' &&
        ['pending', 'running', 'awaiting'].includes(record.status)) ||
      (filter.value === 'completed' && record.status === 'completed') ||
      (filter.value === 'issue' &&
        ['failed', 'cancelled'].includes(record.status))
    const matchesSearch =
      !keyword ||
      record.task_id.toLowerCase().includes(keyword) ||
      record.query.toLowerCase().includes(keyword) ||
      record.session_key.toLowerCase().includes(keyword)
    return matchesFilter && matchesSearch
  })
})

async function refreshVisibleTasks(): Promise<void> {
  refreshing.value = true
  try {
    const total = await loadRemoteTasks()
    pushToast(`已从服务端同步 ${total} 项任务。`, 'success')
  } catch (error) {
    pushToast(
      error instanceof Error ? error.message : '同步任务列表失败。',
      'error',
    )
  } finally {
    refreshing.value = false
  }
}

async function loadRemoteTasks(): Promise<number> {
  try {
    const response = await listTasks(
      { limit: 100, offset: 0 },
      activeToken.value,
    )
    response.items.forEach(upsertFromSummary)
    remoteTotal.value = response.total
    remoteError.value = ''
    return response.total
  } catch (error) {
    remoteError.value =
      error instanceof Error
        ? error.message
        : '无法读取服务端任务列表，当前仅显示浏览器本地索引。'
    throw error
  }
}

async function importRemoteTask(): Promise<void> {
  const taskId = importId.value.trim()
  if (!taskId) {
    pushToast('请输入完整的任务编号。', 'info')
    return
  }
  importing.value = true
  try {
    const task = await getTask(taskId, activeToken.value)
    upsertFromTask(task)
    importId.value = ''
    pushToast('任务已加入本地手稿索引。', 'success')
  } catch (error) {
    pushToast(
      error instanceof Error ? error.message : '载入任务失败。',
      'error',
    )
  } finally {
    importing.value = false
  }
}

function removeLocalRecord(taskId: string): void {
  const record = records.value.find((item) => item.task_id === taskId)
  if (!record) {
    return
  }
  removeRecord(taskId)
  pushToast('已从当前浏览器的任务索引中移除。', 'info')
}

onMounted(() => {
  void loadRemoteTasks().catch(() => undefined)
})

</script>

<template>
  <div class="page page--tasks">
    <header class="page-heading">
      <div>
        <p class="eyebrow">Task archive</p>
        <h1>任务手稿</h1>
        <p>
          任务状态与原始需求从服务端同步；当前浏览器额外保存创作类型和最近打开记录，便于快速返回。
        </p>
      </div>
      <div class="page-heading__count">
        <strong>{{ remoteTotal ?? records.length }}</strong>
        <span>{{ remoteTotal === null ? '本地索引' : '服务端任务' }}</span>
      </div>
    </header>

    <div v-if="remoteError" class="inline-alert inline-alert--warning">
      <AppIcon name="alert" :size="18" />
      <span>{{ remoteError }} 当前保留浏览器本地索引。</span>
    </div>

    <section class="panel archive-toolbar">
      <div class="filter-tabs" role="tablist" aria-label="任务状态筛选">
        <button
          v-for="item in filters"
          :key="item.key"
          type="button"
          role="tab"
          :aria-selected="filter === item.key"
          :class="{ 'filter-tab--active': filter === item.key }"
          @click="filter = item.key"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="archive-toolbar__actions">
        <label class="search-box">
          <AppIcon name="tasks" :size="16" />
          <input v-model="search" type="search" placeholder="搜索要求、编号或会话" />
        </label>
        <button
          class="button button--secondary button--small"
          type="button"
          :disabled="refreshing"
          @click="refreshVisibleTasks"
        >
          <span v-if="refreshing" class="spinner spinner--dark"></span>
          <AppIcon v-else name="refresh" :size="16" />
          {{ refreshing ? '刷新中' : '刷新状态' }}
        </button>
      </div>
    </section>

    <section class="panel import-panel">
      <div>
        <span class="panel__icon"><AppIcon name="link" :size="18" /></span>
        <div>
          <strong>载入已知任务</strong>
          <p>输入任务编号，可从后端确认访问权限并加入本地索引。</p>
        </div>
      </div>
      <form class="import-form" @submit.prevent="importRemoteTask">
        <input
          v-model="importId"
          class="text-input"
          type="text"
          placeholder="粘贴 task_id"
          aria-label="要载入的任务编号"
        />
        <button
          class="button button--secondary button--small"
          type="submit"
          :disabled="importing"
        >
          {{ importing ? '载入中…' : '载入任务' }}
        </button>
      </form>
    </section>

    <section v-if="filteredRecords.length" class="archive-grid">
      <TaskRecordCard
        v-for="record in filteredRecords"
        :key="record.task_id"
        :record="record"
        removable
        @remove="removeLocalRecord"
      />
    </section>

    <section v-else class="empty-state panel">
      <span class="empty-state__seal">稿</span>
      <h2>{{ records.length ? '没有符合条件的任务' : '手稿还没有落笔' }}</h2>
      <p>
        {{
          records.length
            ? '尝试调整筛选条件或搜索词。'
            : '从创作台提交一项续写、起草或一致性检查任务。'
        }}
      </p>
      <RouterLink v-if="!records.length" class="button button--primary" to="/">
        <AppIcon name="pen" :size="17" />
        前往创作台
      </RouterLink>
    </section>
  </div>
</template>
