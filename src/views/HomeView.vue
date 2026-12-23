<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'

import AppIcon from '@/components/AppIcon.vue'
import TaskComposer from '@/components/TaskComposer.vue'
import TaskRecordCard from '@/components/TaskRecordCard.vue'
import { useAuth } from '@/composables/useAuth'
import { useLocalTasks } from '@/composables/useLocalTasks'
import { useToast } from '@/composables/useToast'
import { submitTask } from '@/services/api'
import type { CreationPayload } from '@/types/api'
import { normalizeSessionKey } from '@/utils/format'
import { buildTaskQuery, getCreationMode } from '@/utils/taskModes'

const router = useRouter()
const { activeToken } = useAuth()
const { records, activeCount, saveDraftRecord } = useLocalTasks()
const { pushToast } = useToast()

const creating = ref(false)

const recentRecords = computed(() => records.value.slice(0, 3))
const completedCount = computed(
  () => records.value.filter((item) => item.status === 'completed').length,
)

async function createWritingTask(payload: CreationPayload): Promise<void> {
  creating.value = true
  const query = buildTaskQuery(payload)
  const sessionKey = normalizeSessionKey(payload.sessionKey)
  try {
    const task = await submitTask(
      { query, session_key: sessionKey },
      activeToken.value,
    )
    saveDraftRecord(task, query, payload.mode)
    pushToast(
      `${getCreationMode(payload.mode).title}任务已提交。`,
      'success',
    )
    await router.push(`/tasks/${task.task_id}`)
  } catch (error) {
    pushToast(
      error instanceof Error ? error.message : '提交创作任务失败。',
      'error',
    )
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="page page--home">
    <section class="home-hero">
      <div class="home-hero__copy">
        <p class="eyebrow">AI NOVEL WORKSPACE</p>
        <h1>把灵感，续成<span>下一章。</span></h1>
        <p>
          从续写方向、章节草稿到设定核对，把创作要求交给多智能体拆解、执行与评审。
        </p>
      </div>
      <div class="home-hero__metrics">
        <div>
          <strong>{{ records.length }}</strong>
          <span>本地手稿</span>
        </div>
        <div>
          <strong>{{ activeCount }}</strong>
          <span>正在运行</span>
        </div>
        <div>
          <strong>{{ completedCount }}</strong>
          <span>已经完成</span>
        </div>
      </div>
    </section>

    <div class="home-layout">
      <TaskComposer :loading="creating" @submit="createWritingTask" />

      <aside class="home-rail">
        <section class="panel recent-panel">
          <div class="panel__heading">
            <div>
              <p class="eyebrow">Recent drafts</p>
              <h2>最近手稿</h2>
            </div>
            <RouterLink v-if="records.length" class="text-link" to="/tasks">
              全部
              <AppIcon name="arrowRight" :size="14" />
            </RouterLink>
          </div>

          <div v-if="recentRecords.length" class="recent-list">
            <TaskRecordCard
              v-for="record in recentRecords"
              :key="record.task_id"
              :record="record"
              compact
            />
          </div>
          <div v-else class="empty-inline">
            <span class="empty-inline__icon"><AppIcon name="file" :size="21" /></span>
            <div>
              <strong>还没有创作手稿</strong>
              <p>提交第一项创作任务后，可在这里快速返回。</p>
            </div>
          </div>
        </section>

        <section class="panel process-panel">
          <div class="panel__heading">
            <div>
              <p class="eyebrow">How it works</p>
              <h2>每一次创作都有迹可循</h2>
            </div>
          </div>
          <ol class="process-list">
            <li>
              <span>01</span>
              <div>
                <strong>规划</strong>
                <p>把创作目标拆成可执行子任务</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <strong>编写</strong>
                <p>结合上下文与知识库完成续写或检查</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <strong>评审</strong>
                <p>独立检查问题，必要时带着意见重规划</p>
              </div>
            </li>
          </ol>
        </section>
      </aside>
    </div>
  </div>
</template>
