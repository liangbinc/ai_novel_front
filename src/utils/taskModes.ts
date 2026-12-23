import type { CreationModeId, CreationPayload } from '@/types/api'

export interface CreationModeOption {
  id: CreationModeId
  index: string
  title: string
  summary: string
  placeholder: string
  requirementLabel: string
  contextLabel: string
}

export const CREATION_MODES: CreationModeOption[] = [
  {
    id: 'continue',
    index: '续',
    title: '智能续写',
    summary: '承接已有正文，保持人物、视角与文风一致',
    placeholder:
      '例如：从主角推开门之后继续写，延续悬疑气氛，下一幕揭示来人身份……',
    requirementLabel: '续写方向',
    contextLabel: '已有正文 / 章节结尾',
  },
  {
    id: 'draft',
    index: '章',
    title: '章节起草',
    summary: '依据章纲、设定与冲突生成可编辑初稿',
    placeholder:
      '例如：起草第十二章，围绕夜间码头会面展开，包含一次意料之外的交换……',
    requirementLabel: '本章要求',
    contextLabel: '章纲、设定与前文背景',
  },
  {
    id: 'outline',
    index: '纲',
    title: '大纲生成',
    summary: '整理卷纲、章纲与关键情节节点',
    placeholder:
      '例如：规划第二卷前十章，解决旧案悬念，同时埋下主角身世的新线索……',
    requirementLabel: '规划目标',
    contextLabel: '故事设定、既定剧情与限制',
  },
  {
    id: 'revise',
    index: '改',
    title: '改写润色',
    summary: '针对选区或整章调整节奏、表达和情绪',
    placeholder:
      '例如：压缩对话，增强环境描写，将叙事节奏改得更紧张……',
    requirementLabel: '修改目标',
    contextLabel: '待修改的正文',
  },
  {
    id: 'check',
    index: '校',
    title: '一致性检查',
    summary: '核对人物、时间线、地点、物品与伏笔冲突',
    placeholder:
      '例如：检查第十二至十五章的人物称谓、事件次序和天气描写是否一致……',
    requirementLabel: '检查重点',
    contextLabel: '待检查正文与设定资料',
  },
  {
    id: 'free',
    index: '问',
    title: '自由任务',
    summary: '直接描述小说相关的分析、构思或编写需求',
    placeholder:
      '例如：分析三位配角的行为动机，并给出后续三章可采用的冲突升级方案……',
    requirementLabel: '任务要求',
    contextLabel: '可补充的上下文材料',
  },
]

export function getCreationMode(
  modeId: CreationModeId,
): CreationModeOption {
  return (
    CREATION_MODES.find((mode) => mode.id === modeId) || CREATION_MODES[0]
  )
}

function compactSection(title: string, value: string): string {
  return `【${title}】\n${value.trim()}`
}

export function buildTaskQuery(payload: CreationPayload): string {
  const mode = getCreationMode(payload.mode)
  const sections = [
    `请执行一项小说创作任务：${mode.title}。`,
    compactSection(mode.requirementLabel, payload.requirement),
  ]

  if (payload.contextText.trim()) {
    sections.push(compactSection(mode.contextLabel, payload.contextText))
  }
  if (payload.constraints.trim()) {
    sections.push(compactSection('补充约束', payload.constraints))
  }
  sections.push(
    '【输出要求】\n请直接给出可继续编辑的中文结果；涉及事实核对时说明依据，不要虚构未提供的原著内容。',
  )
  return sections.join('\n\n')
}
