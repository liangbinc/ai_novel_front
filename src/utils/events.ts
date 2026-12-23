import type { StreamEvent } from '@/types/api'

export interface EventPresentation {
  label: string
  title: string
  detail: string
  tone: 'neutral' | 'active' | 'success' | 'warning' | 'danger'
  mark: string
  issues: string[]
}

function recordOf(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {}
}

function stringValue(value: unknown, fallback = ''): string {
  if (value === null || value === undefined) {
    return fallback
  }
  return String(value)
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function issueList(payload: Record<string, unknown>): string[] {
  return Array.isArray(payload.issues)
    ? payload.issues.map(String).filter(Boolean)
    : []
}

export function presentEvent(event: StreamEvent): EventPresentation {
  const kind = event.event.toLowerCase()
  const payload = recordOf(event.data)

  if (kind === 'task_started') {
    return {
      label: 'TASK STARTED',
      title: '任务开始执行',
      detail: `第 ${stringValue(payload.attempt, '1')} 轮创作流程已启动。`,
      tone: 'active',
      mark: '始',
      issues: [],
    }
  }

  if (kind === 'round_started') {
    return {
      label: 'ROUND STARTED',
      title: '进入规划轮次',
      detail: `当前为第 ${stringValue(payload.attempt, '1')} 轮。`,
      tone: 'active',
      mark: '轮',
      issues: [],
    }
  }

  if (kind === 'plan_ready') {
    const count = numberValue(payload.subtask_count)
    const goal = stringValue(payload.goal)
    return {
      label: 'PLAN READY',
      title: '创作计划已生成',
      detail: [
        goal ? `目标：${goal}` : '',
        count !== null ? `共拆分 ${count} 个子任务。` : '',
      ]
        .filter(Boolean)
        .join(' '),
      tone: 'active',
      mark: '纲',
      issues: [],
    }
  }

  if (kind === 'subtask_done') {
    const success = payload.success !== false
    return {
      label: 'SUBTASK DONE',
      title: success ? '子任务执行完成' : '子任务执行失败',
      detail: [
        `子任务 #${stringValue(payload.subtask_id, stringValue(payload.index, '?'))}`,
        `第 ${stringValue(payload.attempts, '1')} 次尝试`,
      ].join('，'),
      tone: success ? 'success' : 'warning',
      mark: success ? '✓' : '!',
      issues: [],
    }
  }

  if (kind === 'review_ready') {
    const passed = payload.passed === true
    const score = numberValue(payload.score)
    return {
      label: 'REVIEW READY',
      title: passed ? '评审通过' : '评审提出修改意见',
      detail:
        score !== null
          ? `综合评分 ${score}/10。`
          : passed
            ? '本轮结果满足任务要求。'
            : '需要进入下一轮调整。',
      tone: passed ? 'success' : 'warning',
      mark: '审',
      issues: issueList(payload),
    }
  }

  if (kind === 'replanned') {
    return {
      label: 'REPLANNED',
      title: '根据评审意见重新规划',
      detail: `准备进入第 ${stringValue(payload.next_attempt, '?')} 轮。`,
      tone: 'warning',
      mark: '重',
      issues: issueList(payload),
    }
  }

  if (kind === 'task_completed') {
    return {
      label: 'TASK COMPLETED',
      title: '创作任务完成',
      detail: `共执行 ${stringValue(payload.attempts_used, '1')} 轮，结果已保存。`,
      tone: 'success',
      mark: '成',
      issues: [],
    }
  }

  if (kind === 'task_failed') {
    const issues = issueList(payload)
    const error = stringValue(payload.error)
    return {
      label: 'TASK FAILED',
      title: payload.degraded ? '任务降级结束' : '任务执行失败',
      detail: error
        ? `原因：${error}`
        : issues.length
          ? `仍有 ${issues.length} 项问题未解决。`
          : '任务未完成，请检查详情后重试。',
      tone: 'danger',
      mark: '止',
      issues,
    }
  }

  if (kind === 'task_cancelled') {
    return {
      label: 'TASK CANCELLED',
      title: '任务已取消',
      detail: '执行已在安全检查点停止，可从已有计划继续。',
      tone: 'warning',
      mark: '停',
      issues: [],
    }
  }

  if (kind === 'tool_audit') {
    const toolName = stringValue(payload.tool_name, '未知工具')
    const agent = stringValue(payload.agent)
    const status = stringValue(payload.status)
    const latency = numberValue(payload.latency_ms)
    return {
      label: 'TOOL AUDIT',
      title: `工具调用 · ${toolName}`,
      detail: [
        agent ? `${agent} 调用` : '',
        status ? `状态 ${status}` : '',
        latency !== null ? `${Math.round(latency)} ms` : '',
      ]
        .filter(Boolean)
        .join('，'),
      tone: status.toLowerCase() === 'success' ? 'neutral' : 'warning',
      mark: '具',
      issues: [],
    }
  }

  return {
    label: event.event.toUpperCase(),
    title: '任务状态更新',
    detail: '收到新的执行事件。',
    tone: 'neutral',
    mark: '·',
    issues: [],
  }
}

export function isTerminalStatus(status: string | null | undefined): boolean {
  return ['completed', 'failed', 'cancelled'].includes(status || '')
}
