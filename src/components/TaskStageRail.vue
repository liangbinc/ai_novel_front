<script setup lang="ts">
import { computed } from 'vue'

import type { StreamEvent, TaskView } from '@/types/api'

const props = defineProps<{
  task: TaskView | null
  events: StreamEvent[]
}>()

type StageState = 'done' | 'active' | 'waiting' | 'blocked'

interface Stage {
  key: string
  index: string
  title: string
  detail: string
  state: StageState
}

function payloadOf(event: StreamEvent): Record<string, unknown> {
  return event.data && typeof event.data === 'object'
    ? (event.data as Record<string, unknown>)
    : {}
}

function lastIndexByKind(kind: string): number {
  for (let index = props.events.length - 1; index >= 0; index -= 1) {
    if (props.events[index].event.toLowerCase() === kind) {
      return index
    }
  }
  return -1
}

const stages = computed<Stage[]>(() => {
  const status = props.task?.status || 'pending'
  const active = ['pending', 'running', 'awaiting'].includes(status)
  const failed = ['failed', 'cancelled'].includes(status)

  const roundStart = lastIndexByKind('round_started')
  const roundEvents = props.events.slice(Math.max(0, roundStart))
  const planIndex = (() => {
    for (let index = roundEvents.length - 1; index >= 0; index -= 1) {
      if (roundEvents[index].event.toLowerCase() === 'plan_ready') {
        return index
      }
    }
    return -1
  })()
  const planEvent = planIndex >= 0 ? roundEvents[planIndex] : null
  const planPayload = planEvent ? payloadOf(planEvent) : {}
  const planTotal =
    typeof planPayload.subtask_count === 'number'
      ? planPayload.subtask_count
      : 0
  const subtaskEvents =
    planIndex >= 0
      ? roundEvents
          .slice(planIndex + 1)
          .filter((event) => event.event.toLowerCase() === 'subtask_done')
      : []
  const subtaskDone = subtaskEvents.length
  let reviewEvent: StreamEvent | undefined
  for (let index = roundEvents.length - 1; index >= 0; index -= 1) {
    if (roundEvents[index].event.toLowerCase() === 'review_ready') {
      reviewEvent = roundEvents[index]
      break
    }
  }
  const reviewPayload = reviewEvent ? payloadOf(reviewEvent) : {}
  const reviewPassed = reviewPayload.passed === true

  const planState: StageState = planEvent
    ? 'done'
    : active
      ? 'active'
      : failed
        ? 'blocked'
        : 'waiting'

  let executeState: StageState = 'waiting'
  if (planEvent) {
    if (planTotal > 0 && subtaskDone >= planTotal) {
      executeState = 'done'
    } else if (active) {
      executeState = 'active'
    } else if (failed) {
      executeState = 'blocked'
    }
  }

  let reviewState: StageState = 'waiting'
  if (reviewEvent) {
    reviewState = 'done'
  } else if (planEvent && executeState === 'done') {
    reviewState = active ? 'active' : failed ? 'blocked' : 'waiting'
  } else if (failed && planEvent) {
    reviewState = 'blocked'
  }

  const finishState: StageState =
    status === 'completed'
      ? 'done'
      : ['failed', 'cancelled'].includes(status)
        ? 'blocked'
        : reviewEvent && reviewPassed
          ? 'active'
          : 'waiting'

  const executeDetail =
    planTotal > 0
      ? `${subtaskDone} / ${planTotal} 个子任务`
      : planEvent
        ? '等待执行子任务'
        : '尚未生成计划'

  return [
    {
      key: 'plan',
      index: '一',
      title: '拆解计划',
      detail: planEvent ? '计划已经生成' : status === 'running' ? '正在规划' : '等待开始',
      state: planState,
    },
    {
      key: 'execute',
      index: '二',
      title: '执行子任务',
      detail: executeDetail,
      state: executeState,
    },
    {
      key: 'review',
      index: '三',
      title: '独立评审',
      detail: reviewEvent
        ? reviewPassed
          ? `通过 · ${String(reviewPayload.score ?? '—')}/10`
          : `需调整 · ${String(reviewPayload.score ?? '—')}/10`
        : executeState === 'done'
          ? '等待评审'
          : '等待全部子任务',
      state: reviewState,
    },
    {
      key: 'finish',
      index: '四',
      title: '归档结果',
      detail:
        status === 'completed'
          ? '已生成最终答案'
          : status === 'failed'
            ? props.task?.degraded
              ? '降级报告'
              : '执行未完成'
            : status === 'cancelled'
              ? '任务已取消'
              : '等待评审通过',
      state: finishState,
    },
  ]
})

const stateLabel: Record<StageState, string> = {
  done: '完成',
  active: '进行中',
  waiting: '等待',
  blocked: '中断',
}
</script>

<template>
  <div class="stage-rail" aria-label="任务执行阶段">
    <div
      v-for="(stage, index) in stages"
      :key="stage.key"
      class="stage"
      :class="`stage--${stage.state}`"
    >
      <div class="stage__track">
        <span class="stage__node">
          <span v-if="stage.state === 'done'">✓</span>
          <span v-else>{{ stage.index }}</span>
        </span>
        <span v-if="index < stages.length - 1" class="stage__line"></span>
      </div>
      <div class="stage__body">
        <span class="stage__eyebrow">{{ stateLabel[stage.state] }}</span>
        <strong>{{ stage.title }}</strong>
        <small>{{ stage.detail }}</small>
      </div>
    </div>
  </div>
</template>
