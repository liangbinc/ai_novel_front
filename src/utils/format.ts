export function formatDate(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatFullDate(value: string | number | Date): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) {
    return '—'
  }
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('zh-CN').format(value)
}

export function compactTaskId(taskId: string): string {
  if (taskId.length <= 14) {
    return taskId
  }
  return `${taskId.slice(0, 7)}…${taskId.slice(-5)}`
}

export function normalizeSessionKey(value: string): string {
  return (
    value
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^a-zA-Z0-9_\-\u4e00-\u9fff]/g, '')
      .slice(0, 64) || 'default'
  )
}
