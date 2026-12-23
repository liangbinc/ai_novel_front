<script setup lang="ts">
import { computed } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import type { LocalTaskRecord } from '@/types/api'
import { compactTaskId, formatDate } from '@/utils/format'
import { getCreationMode } from '@/utils/taskModes'

const props = defineProps<{
  record: LocalTaskRecord
  compact?: boolean
  removable?: boolean
}>()

const emit = defineEmits<{
  remove: [taskId: string]
}>()

const mode = computed(() => getCreationMode(props.record.mode))
const excerpt = computed(() =>
  props.record.query.replace(/\s+/g, ' ').slice(0, 120),
)
</script>

<template>
  <article class="record-card" :class="{ 'record-card--compact': compact }">
    <RouterLink class="record-card__link" :to="`/tasks/${record.task_id}`">
      <span class="record-card__mode">{{ mode.index }}</span>
      <span class="record-card__body">
        <span class="record-card__meta">
          <strong>{{ mode.title }}</strong>
          <StatusBadge :status="record.status" />
        </span>
        <span class="record-card__query">{{ excerpt || `任务 ${record.task_id}` }}</span>
        <span class="record-card__footer">
          <span><AppIcon name="clock" :size="13" />{{ formatDate(record.updated_at) }}</span>
          <span>#{{ compactTaskId(record.task_id) }}</span>
          <span v-if="record.attempt">第 {{ record.attempt }} 轮</span>
        </span>
      </span>
      <AppIcon class="record-card__arrow" name="chevronRight" :size="18" />
    </RouterLink>
    <button
      v-if="removable"
      class="icon-button icon-button--ghost record-card__remove"
      type="button"
      title="仅从本地索引移除"
      aria-label="从本地任务索引移除"
      @click="emit('remove', record.task_id)"
    >
      <AppIcon name="trash" :size="16" />
    </button>
  </article>
</template>
