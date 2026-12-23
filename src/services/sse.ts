import { ApiError, API_BASE_URL } from '@/services/api'
import type { StreamEvent } from '@/types/api'

interface StreamTaskEventsOptions {
  taskId: string
  token: string | null
  lastEventId?: string | null
  signal: AbortSignal
  onOpen?: () => void
  onEvent: (event: StreamEvent) => void
  onDone: (data: unknown) => void
}

function parseEventBlock(block: string): StreamEvent | null {
  let id: string | null = null
  let event = 'message'
  const dataLines: string[] = []

  for (const rawLine of block.split('\n')) {
    if (!rawLine || rawLine.startsWith(':')) {
      continue
    }
    const separator = rawLine.indexOf(':')
    const field = separator === -1 ? rawLine : rawLine.slice(0, separator)
    const value =
      separator === -1
        ? ''
        : rawLine.slice(separator + 1).replace(/^ /, '')

    if (field === 'id') {
      id = value || null
    } else if (field === 'event') {
      event = value || 'message'
    } else if (field === 'data') {
      dataLines.push(value)
    }
  }

  if (!dataLines.length && event !== 'done') {
    return null
  }

  const dataText = dataLines.join('\n')
  let data: unknown = dataText
  if (dataText) {
    try {
      data = JSON.parse(dataText)
    } catch {
      data = dataText
    }
  }

  return {
    id,
    event,
    data,
    receivedAt: new Date().toISOString(),
  }
}

function parseErrorPayload(status: number, text: string): ApiError {
  let detail = `事件流连接失败（HTTP ${status}）`
  try {
    const payload = JSON.parse(text) as { detail?: string }
    if (typeof payload.detail === 'string') {
      detail = payload.detail
    }
  } catch {
    // 非 JSON 响应使用通用错误。
  }
  return new ApiError(status, detail)
}

/**
 * 使用 fetch 读取 SSE。
 *
 * 浏览器原生 EventSource 不支持自定义 Authorization 请求头，因此这里手动解析
 * text/event-stream，并支持 Last-Event-ID 续接。
 */
export async function streamTaskEvents(
  options: StreamTaskEventsOptions,
): Promise<void> {
  const headers = new Headers({
    Accept: 'text/event-stream',
    'Cache-Control': 'no-cache',
  })
  if (options.token) {
    headers.set('Authorization', `Bearer ${options.token}`)
  }
  if (options.lastEventId) {
    headers.set('Last-Event-ID', options.lastEventId)
  }

  const response = await fetch(
    `${API_BASE_URL}/tasks/${encodeURIComponent(options.taskId)}/events`,
    {
      method: 'GET',
      headers,
      signal: options.signal,
      cache: 'no-store',
    },
  )

  if (!response.ok) {
    throw parseErrorPayload(response.status, await response.text())
  }
  if (!response.body) {
    throw new ApiError(0, '当前浏览器不支持流式响应。')
  }

  options.onOpen?.()
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let completed = false

  while (!completed) {
    const { value, done } = await reader.read()
    if (done) {
      break
    }
    buffer += decoder.decode(value, { stream: true })
    buffer = buffer.replace(/\r\n/g, '\n')

    let boundary = buffer.indexOf('\n\n')
    while (boundary >= 0) {
      const block = buffer.slice(0, boundary)
      buffer = buffer.slice(boundary + 2)
      const parsed = parseEventBlock(block)
      if (parsed) {
        if (parsed.event === 'done') {
          options.onDone(parsed.data)
          completed = true
          break
        }
        options.onEvent(parsed)
      }
      boundary = buffer.indexOf('\n\n')
    }
  }

  if (completed) {
    await reader.cancel().catch(() => undefined)
  }
}
