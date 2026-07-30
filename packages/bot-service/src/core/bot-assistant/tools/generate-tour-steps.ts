import OpenAI from 'openai'
import { Model } from 'mongoose'
import { BusinessFlowDocument } from '../../../db/business-flow.schema'
import { EBotSSEType, ITourStep, TBotSSEEvent } from '@bot/shared'

export const generateTourStepsTool: OpenAI.Chat.ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'generate_tour_steps',
    description:
      '根据业务流程生成前端页面引导步骤（Tour）。当用户说「带我走一遍」「引导我」「演示一下」「怎么操作」等需要逐步引导完成操作时调用。从业务流程数据中提取步骤，生成包含页面元素选择器和提示内容的引导步骤。',
    parameters: {
      type: 'object',
      properties: {
        siteId: { type: 'string', description: '站点ID' },
        flowId: {
          type: 'string',
          description: '指定流程ID，如 trainee-full-lifecycle。不传则根据 currentPageId 自动匹配',
        },
        currentPageId: {
          type: 'string',
          description: '用户当前所在页面的 pageId，用于定位流程位置和匹配相关流程',
        },
        taskDescription: {
          type: 'string',
          description: '用户想要完成的任务描述，用于模糊匹配流程',
        },
      },
      required: ['siteId'],
    },
  },
}

/**
 * 根据 flow step 推断 CSS 选择器
 *
 * 优先级：
 * 1. step 显式指定了 selector
 * 2. step 有 action → [data-action="actionId"]
 * 3. step 有 section → [data-section="sectionId"]
 * 4. fallback → [data-page="pageId"]
 */
function deriveSelector(step: any): string {
  if (step.selector) return step.selector
  if (step.action) return `[data-action="${step.action}"]`
  if (step.section) return `[data-section="${step.section}"]`
  return `[data-page="${step.pageId}"]`
}

function inferPlacement(step: any): ITourStep['placement'] {
  if (step.placement && ['top', 'bottom', 'left', 'right'].includes(step.placement)) {
    return step.placement as ITourStep['placement']
  }
  return 'bottom'
}

export async function executeGenerateTourSteps(
  params: {
    siteId: string
    flowId?: string
    currentPageId?: string
    taskDescription?: string
  },
  businessFlowModel: Model<BusinessFlowDocument>,
  onEvent: (event: TBotSSEEvent) => void,
): Promise<string> {
  const doc = await businessFlowModel.findOne({ siteId: params.siteId }).lean()

  if (!doc || !doc.flows || doc.flows.length === 0) {
    return JSON.stringify({
      success: false,
      message: '该站点暂无业务流程数据，无法生成引导。请直接给用户文字指引。',
    })
  }

  let matchedFlow: any = null

  // 按 flowId 精确匹配
  if (params.flowId) {
    matchedFlow = doc.flows.find((f) => f.flowId === params.flowId)
  }

  // 按 currentPageId 匹配包含该页面的流程
  let candidates: any[] = []
  if (!matchedFlow && params.currentPageId) {
    candidates = doc.flows.filter((f) =>
      f.steps.some((s) => s.pageId === params.currentPageId),
    )
    if (candidates.length === 1) {
      matchedFlow = candidates[0]
    }
  }

  /**
   * 评分匹配：拆分 taskDescription 为词，计算候选流程的相关度得分
   * 返回得分最高的流程（需 > 0 分），多个同分时返回 null（仍模糊）
   */
  function scoreFlow(flow: any, taskDesc: string): number {
    const target = taskDesc.toLowerCase()
    let score = 0
    if (flow.title.toLowerCase().includes(target)) score += 10
    if (flow.description.toLowerCase().includes(target)) score += 5
    for (const s of flow.steps) {
      if (s.title.toLowerCase().includes(target)) score += 8
      if (s.detail.toLowerCase().includes(target)) score += 3
    }
    // 按单字拆分（中文），2字及以上命中即加分
    if (target.length >= 2) {
      for (let i = 0; i <= target.length - 2; i++) {
        const bigram = target.slice(i, i + 2)
        if (flow.title.toLowerCase().includes(bigram)) score += 1
        for (const s of flow.steps) {
          if (s.title.toLowerCase().includes(bigram)) score += 2
          if (s.detail.toLowerCase().includes(bigram)) score += 1
        }
      }
    }
    return score
  }

  // 有多个候选流程时，尝试用 taskDescription 进一步筛选
  if (!matchedFlow && candidates.length > 1 && params.taskDescription) {
    const scored = candidates
      .map((f) => ({ flow: f, score: scoreFlow(f, params.taskDescription!) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)

    if (scored.length === 1) {
      matchedFlow = scored[0].flow
    } else if (scored.length > 1 && scored[0].score > scored[1].score) {
      // 最高分唯一 → 直接选中
      matchedFlow = scored[0].flow
    } else if (scored.length > 1) {
      // 多个同分，返回缩小后的候选列表
      return JSON.stringify({
        success: false,
        multipleFlows: true,
        candidates: scored.map((x) => ({
          flowId: x.flow.flowId,
          title: x.flow.title,
          description: x.flow.description,
        })),
        message: '当前页面属于多个业务流程，请根据用户描述选择最匹配的 flowId 后重新调用。',
      })
    }
    // scored 为空 → 继续走其他匹配路径
  }

  // 多个候选但无 taskDescription → 返回候选列表
  if (!matchedFlow && candidates.length > 1) {
    return JSON.stringify({
      success: false,
      multipleFlows: true,
      candidates: candidates.map((f) => ({
        flowId: f.flowId,
        title: f.title,
        description: f.description,
      })),
      message: '当前页面属于多个业务流程，请根据用户描述选择最匹配的 flowId 后重新调用。',
    })
  }

  // 按 taskDescription 关键字全局匹配（currentPageId 无匹配时）
  if (!matchedFlow && params.taskDescription) {
    const kw = params.taskDescription.toLowerCase()
    matchedFlow = doc.flows.find(
      (f) =>
        f.title.toLowerCase().includes(kw) ||
        f.description.toLowerCase().includes(kw) ||
        f.steps.some(
          (s) =>
            s.title.toLowerCase().includes(kw) ||
            s.detail.toLowerCase().includes(kw),
        ),
    )
  }

  if (!matchedFlow) {
    return JSON.stringify({
      success: false,
      availableFlows: doc.flows.map((f) => ({
        flowId: f.flowId,
        title: f.title,
        description: f.description,
      })),
      message: params.flowId
        ? `未找到流程 ${params.flowId}，请从 availableFlows 中选择`
        : '未找到匹配的流程，请从 availableFlows 中选择合适的流程或直接给用户文字指引',
    })
  }

  // 生成 tour steps
  const tourSteps: ITourStep[] = matchedFlow.steps.map((step: any) => ({
    selector: deriveSelector(step),
    placement: inferPlacement(step),
    title: step.title,
    description: step.detail || '',
  }))

  onEvent({
    type: EBotSSEType.TOUR_GUIDE,
    flowId: matchedFlow.flowId,
    flowTitle: matchedFlow.title,
    steps: tourSteps,
  })

  return JSON.stringify({
    success: true,
    flowId: matchedFlow.flowId,
    flowTitle: matchedFlow.title,
    totalSteps: tourSteps.length,
    steps: tourSteps.map((s, i) => ({
      step: i + 1,
      title: s.title,
      description: s.description,
      selector: s.selector,
    })),
  })
}
