export type TaskStatus =
  | 'pending'
  | 'running'
  | 'awaiting'
  | 'completed'
  | 'failed'
  | 'cancelled'

export interface TaskSubTask {
  id: number
  title: string
  instruction: string
  needs_tool: boolean
  tool_hint: string | null
}

export interface TaskPlan {
  goal: string
  subtasks: TaskSubTask[]
}

export interface TaskStepResult {
  subtask_id: number
  title: string
  output: string
  success: boolean
  attempts: number
}

export interface TaskVerdict {
  passed: boolean
  score: number
  issues: string[]
  final_answer: string
}

export interface TaskResult {
  passed: boolean
  final_answer: string
  subtask_results: TaskStepResult[]
  unresolved_issues: string[]
  attempts_used: number
  degraded: boolean
}

export interface TaskView {
  task_id: string
  session_key: string
  query: string
  status: TaskStatus
  attempt: number
  next_subtask_index: number
  feedback: string[]
  plan: TaskPlan | null
  results: TaskStepResult[]
  verdict: TaskVerdict | null
  result: TaskResult | null
  final_answer: string | null
  issues: string[]
  degraded: boolean
  error: string | null
  created_at: string
  updated_at: string
}

export interface NovelTaskLink {
  task_id: string
  project_id: string
  chapter_id: string | null
  task_type: string
  candidate_revision_id: string | null
  created_at: string
  updated_at: string
}

export interface TaskSummary {
  task_id: string
  session_key: string
  query: string
  status: TaskStatus
  attempt: number
  next_subtask_index: number
  degraded: boolean
  error: string | null
  final_answer_preview: string | null
  created_at: string
  updated_at: string
  novel_link: NovelTaskLink | null
}

export interface TaskListResponse {
  items: TaskSummary[]
  total: number
  limit: number
  offset: number
}

export interface TaskCreateRequest {
  query: string
  session_key?: string
  task_id?: string | null
}

export interface TaskResumeRequest {
  force_replan: boolean
}

export interface TaskCancelResponse {
  task_id: string
  status: TaskStatus | 'cancelling'
  changed: boolean
}

export interface TokenAggregateBucket {
  input_tokens: number
  output_tokens: number
  total_tokens: number
  calls: number
  unknown_calls: number
}

export interface TokenRecord {
  task_id: string
  attempt: number
  stage: string
  agent: string
  model: string
  reply_id: string | null
  subtask_id: number | null
  input_tokens: number
  output_tokens: number
  cache_input_tokens: number
  cache_creation_input_tokens: number
  latency_ms: number
  usage_available: boolean
  total_tokens: number
}

export interface TokenUsageSnapshot {
  total_tokens: number
  unknown_calls: number
  records: TokenRecord[]
  by_stage: Record<string, TokenAggregateBucket>
  by_agent: Record<string, TokenAggregateBucket>
  by_model: Record<string, TokenAggregateBucket>
  by_attempt: Record<string, TokenAggregateBucket>
}

export interface StreamEvent {
  id: string | null
  event: string
  data: unknown
  receivedAt: string
}

export interface CreationPayload {
  mode: CreationModeId
  requirement: string
  contextText: string
  constraints: string
  sessionKey: string
}

export type CreationModeId =
  | 'continue'
  | 'draft'
  | 'outline'
  | 'revise'
  | 'check'
  | 'free'

export interface LocalTaskRecord {
  task_id: string
  query: string
  session_key: string
  mode: CreationModeId
  status: TaskStatus
  attempt: number
  final_answer: string | null
  issues: string[]
  degraded: boolean
  error: string | null
  created_at: string
  updated_at: string
}
