<script setup lang="ts">
import { computed, ref } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import type {
  TokenAggregateBucket,
  TokenUsageSnapshot,
} from '@/types/api'
import { formatNumber } from '@/utils/format'

const props = defineProps<{
  usage: TokenUsageSnapshot | null
  running?: boolean
}>()

type AggregateKey = 'by_stage' | 'by_agent' | 'by_model' | 'by_attempt'

const tabs: Array<{ key: AggregateKey; label: string }> = [
  { key: 'by_stage', label: '阶段' },
  { key: 'by_agent', label: '角色' },
  { key: 'by_model', label: '模型' },
  { key: 'by_attempt', label: '轮次' },
]

const activeTab = ref<AggregateKey>('by_stage')

const buckets = computed(() => {
  if (!props.usage) {
    return []
  }
  const entries = Object.entries(props.usage[activeTab.value] || {})
  return entries
    .map(([key, bucket]) => ({ key, bucket }))
    .sort((left, right) => right.bucket.total_tokens - left.bucket.total_tokens)
})

const maxTokens = computed(() =>
  Math.max(1, ...buckets.value.map((item) => item.bucket.total_tokens)),
)

const totalCalls = computed(() =>
  (props.usage?.records || []).length,
)

function widthFor(bucket: TokenAggregateBucket): string {
  return `${Math.max(4, (bucket.total_tokens / maxTokens.value) * 100)}%`
}

function labelFor(key: string): string {
  const labels: Record<string, string> = {
    planner: 'Planner · 规划',
    executor: 'Executor · 执行',
    reviewer: 'Reviewer · 评审',
    librarian: 'Librarian · 资料',
    memory_writeback: 'ReMe · 记忆写回',
    embedding: 'Embedding · 向量',
    unknown: '未分类',
    '': '未记录',
  }
  return labels[key] || key
}
</script>

<template>
  <section class="panel usage-panel">
    <div class="panel__heading">
      <div>
        <p class="eyebrow">Token ledger</p>
        <h2>模型用量</h2>
      </div>
      <span class="panel__icon"><AppIcon name="coins" :size="19" /></span>
    </div>

    <div class="usage-total">
      <div>
        <span>累计 Token</span>
        <strong>{{ formatNumber(usage?.total_tokens || 0) }}</strong>
      </div>
      <div>
        <span>模型调用</span>
        <strong>{{ formatNumber(totalCalls) }}</strong>
      </div>
    </div>

    <p v-if="running" class="usage-note">
      <AppIcon name="clock" :size="14" />
      Token 账本会在任务阶段完成后写入持久报表。
    </p>
    <p v-if="usage?.unknown_calls" class="usage-note usage-note--warning">
      <AppIcon name="alert" :size="14" />
      有 {{ usage.unknown_calls }} 次调用未返回精确用量。
    </p>

    <div class="usage-tabs" role="tablist" aria-label="Token 聚合维度">
      <button
        v-for="tab in tabs"
        :key="tab.key"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.key"
        :class="{ 'usage-tab--active': activeTab === tab.key }"
        @click="activeTab = tab.key"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="buckets.length" class="usage-bars">
      <div v-for="item in buckets" :key="item.key" class="usage-row">
        <div class="usage-row__label">
          <span>{{ labelFor(item.key) }}</span>
          <strong>{{ formatNumber(item.bucket.total_tokens) }}</strong>
        </div>
        <div class="usage-row__track">
          <span :style="{ width: widthFor(item.bucket) }"></span>
        </div>
        <small>
          输入 {{ formatNumber(item.bucket.input_tokens) }} · 输出
          {{ formatNumber(item.bucket.output_tokens) }} · {{ item.bucket.calls }} 次
        </small>
      </div>
    </div>

    <div v-else class="usage-empty">
      <AppIcon name="coins" :size="22" />
      <p>任务开始调用模型后，这里会按所选维度显示用量。</p>
    </div>
  </section>
</template>
