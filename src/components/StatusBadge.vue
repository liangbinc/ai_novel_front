<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  status: string
}>()

const config: Record<string, { label: string; tone: string }> = {
  pending: { label: '等待开始', tone: 'muted' },
  running: { label: '执行中', tone: 'running' },
  awaiting: { label: '等待处理', tone: 'warning' },
  completed: { label: '已完成', tone: 'success' },
  failed: { label: '未通过', tone: 'danger' },
  cancelled: { label: '已取消', tone: 'muted' },
  cancelling: { label: '正在取消', tone: 'warning' },
}

const meta = computed(
  () => config[props.status] || { label: props.status, tone: 'muted' },
)
</script>

<template>
  <span class="status-badge" :class="`status-badge--${meta.tone}`">
    <span class="status-badge__dot"></span>
    {{ meta.label }}
  </span>
</template>
