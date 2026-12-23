import { computed, ref } from 'vue'

import type {
  CreationModeId,
  LocalTaskRecord,
  TaskSummary,
  TaskStatus,
  TaskView,
} from '@/types/api'

const STORAGE_KEY = 'ai-novel.local-tasks.v1'

function loadRecords(): LocalTaskRecord[] {
  if (typeof window === 'undefined') {
    return []
  }
  try {
    const value = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) || '[]',
    ) as unknown
    return Array.isArray(value) ? (value as LocalTaskRecord[]) : []
  } catch {
    return []
  }
}

const records = ref<LocalTaskRecord[]>(
  loadRecords().sort((left, right) =>
    right.updated_at.localeCompare(left.updated_at),
  ),
)

function persist(): void {
  records.value = [...records.value]
    .sort((left, right) => right.updated_at.localeCompare(left.updated_at))
    .slice(0, 200)
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records.value))
}

function upsertFromTask(
  task: TaskView,
  mode?: CreationModeId,
): LocalTaskRecord {
  const existing = records.value.find((item) => item.task_id === task.task_id)
  const record: LocalTaskRecord = {
    task_id: task.task_id,
    query: task.query || existing?.query || '',
    session_key: task.session_key,
    mode: mode || existing?.mode || 'free',
    status: task.status,
    attempt: task.attempt,
    final_answer: task.final_answer,
    issues: task.issues,
    degraded: task.degraded,
    error: task.error,
    created_at: task.created_at,
    updated_at: task.updated_at,
  }
  records.value = [
    record,
    ...records.value.filter((item) => item.task_id !== task.task_id),
  ]
  persist()
  return record
}

function saveDraftRecord(
  task: TaskView,
  query: string,
  mode: CreationModeId,
): void {
  const existing = records.value.find((item) => item.task_id === task.task_id)
  const record: LocalTaskRecord = {
    task_id: task.task_id,
    query,
    session_key: task.session_key,
    mode,
    status: task.status,
    attempt: task.attempt,
    final_answer: task.final_answer,
    issues: task.issues,
    degraded: task.degraded,
    error: task.error,
    created_at: task.created_at,
    updated_at: task.updated_at,
  }
  records.value = [
    record,
    ...records.value.filter((item) => item.task_id !== existing?.task_id),
  ]
  persist()
}

function upsertFromSummary(summary: TaskSummary): LocalTaskRecord {
  const existing = records.value.find(
    (item) => item.task_id === summary.task_id,
  )
  const record: LocalTaskRecord = {
    task_id: summary.task_id,
    query: summary.query || existing?.query || '',
    session_key: summary.session_key,
    mode: existing?.mode || 'free',
    status: summary.status,
    attempt: summary.attempt,
    final_answer: summary.final_answer_preview,
    issues: existing?.issues || [],
    degraded: summary.degraded,
    error: summary.error,
    created_at: summary.created_at,
    updated_at: summary.updated_at,
  }
  records.value = [
    record,
    ...records.value.filter((item) => item.task_id !== summary.task_id),
  ]
  persist()
  return record
}

function patchStoredStatus(
  taskId: string,
  status: TaskStatus | 'cancelling',
): void {
  records.value = records.value.map((item) =>
    item.task_id === taskId
      ? {
          ...item,
          status: status === 'cancelling' ? item.status : status,
          updated_at: new Date().toISOString(),
        }
      : item,
  )
  persist()
}

function removeRecord(taskId: string): void {
  records.value = records.value.filter((item) => item.task_id !== taskId)
  persist()
}

const activeCount = computed(
  () =>
    records.value.filter((item) =>
      ['pending', 'running', 'awaiting'].includes(item.status),
    ).length,
)

export function useLocalTasks() {
  return {
    records,
    activeCount,
    upsertFromTask,
    upsertFromSummary,
    saveDraftRecord,
    patchStoredStatus,
    removeRecord,
  }
}
