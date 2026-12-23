<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import type { StreamEvent } from '@/types/api'
import { presentEvent } from '@/utils/events'
import { formatFullDate } from '@/utils/format'

const props = defineProps<{
  events: StreamEvent[]
}>()

const scroller = ref<HTMLElement | null>(null)

watch(
  () => props.events.length,
  async () => {
    await nextTick()
    if (scroller.value) {
      scroller.value.scrollTop = scroller.value.scrollHeight
    }
  },
)
</script>

<template>
  <div ref="scroller" class="timeline-scroll">
    <div v-if="!events.length" class="empty-inline">
      <span class="empty-inline__icon"><AppIcon name="activity" :size="21" /></span>
      <div>
        <strong>等待第一条执行事件</strong>
        <p>后台任务启动后，规划、执行与评审进度会依次出现在这里。</p>
      </div>
    </div>

    <ol v-else class="timeline">
      <li
        v-for="(event, index) in events"
        :key="event.id || `${event.event}-${index}`"
        class="timeline__item"
        :class="`timeline__item--${presentEvent(event).tone}`"
      >
        <div class="timeline__rail">
          <span class="timeline__mark">{{ presentEvent(event).mark }}</span>
          <span v-if="index < events.length - 1" class="timeline__line"></span>
        </div>
        <div class="timeline__card">
          <div class="timeline__meta">
            <span class="timeline__kind">{{ presentEvent(event).label }}</span>
            <time>{{ formatFullDate(event.receivedAt) }}</time>
          </div>
          <h3>{{ presentEvent(event).title }}</h3>
          <p>{{ presentEvent(event).detail }}</p>
          <ul v-if="presentEvent(event).issues.length" class="issue-list">
            <li v-for="issue in presentEvent(event).issues" :key="issue">
              {{ issue }}
            </li>
          </ul>
        </div>
      </li>
    </ol>
  </div>
</template>
