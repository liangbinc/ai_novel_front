import type {
  TaskCancelResponse,
  TaskCreateRequest,
  TaskResumeRequest,
  TaskListResponse,
  TaskStatus,
  TaskView,
  TokenUsageSnapshot,
} from '@/types/api'

function normalizeBaseUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed || trimmed === '/') {
    return ''
  }
  return trimmed.replace(/\/+$/, '')
}

export const API_BASE_URL = normalizeBaseUrl(
  import.meta.env.VITE_API_BASE_URL || '/api',
)

export const API_DISPLAY_URL = API_BASE_URL || '/'

export class ApiError extends Error {
  readonly status: number
  readonly detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
  }
}

function buildHeaders(
  token: string | null,
  options: { json?: boolean; accept?: string } = {},
): Headers {
  const headers = new Headers()
  if (options.json) {
    headers.set('Content-Type', 'application/json')
  }
  if (options.accept) {
    headers.set('Accept', options.accept)
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  return headers
}

async function extractError(response: Response): Promise<ApiError> {
  let detail = `请求失败（HTTP ${response.status}）`
  try {
    const payload = (await response.json()) as {
      detail?: string | Array<{ msg?: string }>
      message?: string
    }
    if (typeof payload.detail === 'string') {
      detail = payload.detail
    } else if (Array.isArray(payload.detail)) {
      detail = payload.detail
        .map((item) => item.msg)
        .filter(Boolean)
        .join('；')
    } else if (payload.message) {
      detail = payload.message
    }
  } catch {
    // 非 JSON 错误响应保留通用提示，避免掩盖真实 HTTP 状态。
  }
  return new ApiError(response.status, detail)
}

async function requestJson<T>(
  path: string,
  options: RequestInit & { token: string | null },
): Promise<T> {
  const { token, headers, ...init } = options
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: headers ?? buildHeaders(token),
  })
  if (!response.ok) {
    throw await extractError(response)
  }
  return (await response.json()) as T
}

export async function submitTask(
  payload: TaskCreateRequest,
  token: string | null,
): Promise<TaskView> {
  return requestJson<TaskView>('/tasks', {
    method: 'POST',
    token,
    headers: buildHeaders(token, { json: true }),
    body: JSON.stringify(payload),
  })
}

export async function getTask(
  taskId: string,
  token: string | null,
): Promise<TaskView> {
  return requestJson<TaskView>(`/tasks/${encodeURIComponent(taskId)}`, {
    method: 'GET',
    token,
    headers: buildHeaders(token),
  })
}

export async function listTasks(
  options: {
    status?: TaskStatus
    limit?: number
    offset?: number
  },
  token: string | null,
): Promise<TaskListResponse> {
  const params = new URLSearchParams()
  if (options.status) {
    params.set('status', options.status)
  }
  params.set('limit', String(options.limit ?? 20))
  params.set('offset', String(options.offset ?? 0))
  return requestJson<TaskListResponse>(`/tasks?${params.toString()}`, {
    method: 'GET',
    token,
    headers: buildHeaders(token),
  })
}

export async function resumeTask(
  taskId: string,
  payload: TaskResumeRequest,
  token: string | null,
): Promise<TaskView> {
  return requestJson<TaskView>(
    `/tasks/${encodeURIComponent(taskId)}/resume`,
    {
      method: 'POST',
      token,
      headers: buildHeaders(token, { json: true }),
      body: JSON.stringify(payload),
    },
  )
}

export async function cancelTask(
  taskId: string,
  token: string | null,
): Promise<TaskCancelResponse> {
  return requestJson<TaskCancelResponse>(
    `/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
      token,
      headers: buildHeaders(token),
    },
  )
}

export async function getTaskUsage(
  taskId: string,
  token: string | null,
): Promise<TokenUsageSnapshot> {
  return requestJson<TokenUsageSnapshot>(
    `/tasks/${encodeURIComponent(taskId)}/usage`,
    {
      method: 'GET',
      token,
      headers: buildHeaders(token),
    },
  )
}
