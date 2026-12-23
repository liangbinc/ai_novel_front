<script setup lang="ts">
import { computed, ref } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import type { CreationModeId, CreationPayload } from '@/types/api'
import { CREATION_MODES, getCreationMode } from '@/utils/taskModes'

defineProps<{
  loading?: boolean
}>()

const emit = defineEmits<{
  submit: [payload: CreationPayload]
}>()

const selectedMode = ref<CreationModeId>('continue')
const requirement = ref('')
const contextText = ref('')
const constraints = ref('')
const sessionKey = ref(
  window.localStorage.getItem('ai-novel.session-key') || 'novel-draft',
)
const validationMessage = ref('')

const mode = computed(() => getCreationMode(selectedMode.value))
const contextLength = computed(() => contextText.value.trim().length)
const requirementLength = computed(() => requirement.value.trim().length)

function chooseMode(modeId: CreationModeId): void {
  selectedMode.value = modeId
  validationMessage.value = ''
}

function submit(): void {
  if (!requirement.value.trim()) {
    validationMessage.value = `请填写${mode.value.requirementLabel}。`
    return
  }
  validationMessage.value = ''
  window.localStorage.setItem('ai-novel.session-key', sessionKey.value)
  emit('submit', {
    mode: selectedMode.value,
    requirement: requirement.value,
    contextText: contextText.value,
    constraints: constraints.value,
    sessionKey: sessionKey.value,
  })
}
</script>

<template>
  <form class="composer" @submit.prevent="submit">
    <div class="composer__heading">
      <div>
        <p class="eyebrow">New writing task</p>
        <h2>展开一张新的稿纸</h2>
      </div>
      <div class="composer__seal" aria-hidden="true">{{ mode.index }}</div>
    </div>

    <div class="mode-grid" role="tablist" aria-label="创作任务类型">
      <button
        v-for="item in CREATION_MODES"
        :key="item.id"
        class="mode-card"
        :class="{ 'mode-card--active': selectedMode === item.id }"
        type="button"
        role="tab"
        :aria-selected="selectedMode === item.id"
        @click="chooseMode(item.id)"
      >
        <span class="mode-card__index">{{ item.index }}</span>
        <span class="mode-card__text">
          <strong>{{ item.title }}</strong>
          <small>{{ item.summary }}</small>
        </span>
        <span class="mode-card__check">
          <AppIcon v-if="selectedMode === item.id" name="check" :size="14" />
        </span>
      </button>
    </div>

    <div class="composer__field">
      <div class="field-heading">
        <label class="field-label" for="creation-requirement">
          {{ mode.requirementLabel }}
        </label>
        <span>{{ requirementLength }} 字</span>
      </div>
      <textarea
        id="creation-requirement"
        v-model="requirement"
        class="text-area text-area--lead"
        :placeholder="mode.placeholder"
        rows="5"
        @input="validationMessage = ''"
      ></textarea>
      <p v-if="validationMessage" class="form-error">{{ validationMessage }}</p>
    </div>

    <div class="composer__field">
      <div class="field-heading">
        <label class="field-label" for="creation-context">
          {{ mode.contextLabel }}
          <span class="optional-tag">可选</span>
        </label>
        <span>{{ contextLength }} 字</span>
      </div>
      <textarea
        id="creation-context"
        v-model="contextText"
        class="text-area"
        placeholder="粘贴已有正文、前情摘要、人物设定或本章章纲。材料越明确，生成结果越可控。"
        rows="6"
      ></textarea>
    </div>

    <div class="composer__two-column">
      <div class="composer__field">
        <label class="field-label" for="creation-constraints">补充约束</label>
        <input
          id="creation-constraints"
          v-model="constraints"
          class="text-input"
          type="text"
          placeholder="如：第一人称、约 3000 字、悬疑克制风格"
        />
      </div>
      <div class="composer__field">
        <label class="field-label" for="creation-session">作品 / 会话标识</label>
        <input
          id="creation-session"
          v-model="sessionKey"
          class="text-input"
          type="text"
          maxlength="64"
          placeholder="novel-draft"
        />
      </div>
    </div>

    <div class="composer__footer">
      <p>
        <AppIcon name="sparkles" :size="15" />
        提交后将在后台执行，可实时查看规划、子任务与评审进度
      </p>
      <button
        class="button button--primary button--large"
        type="submit"
        :disabled="loading"
      >
        <span v-if="loading" class="spinner"></span>
        <AppIcon v-else name="pen" :size="18" />
        {{ loading ? '正在提交…' : `开始${mode.title}` }}
        <AppIcon v-if="!loading" name="arrowRight" :size="18" />
      </button>
    </div>
  </form>
</template>
