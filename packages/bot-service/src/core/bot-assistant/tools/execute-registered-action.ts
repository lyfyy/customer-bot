import OpenAI from 'openai'
import { Model } from 'mongoose'
import { PageCapability, PageCapabilityDocument } from '../../../db/page-capability.schema'
import { EBotSSEType, TBotSSEEvent } from '@bot/shared'

export const executeRegisteredActionTool: OpenAI.Chat.ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'execute_registered_action',
    description: '代替用户执行已注册的操作动作。userConfirmed=false 时只生成确认摘要，不执行；userConfirmed=true 时实际执行（需前端已注册对应 action 处理函数）。',
    parameters: {
      type: 'object',
      properties: {
        siteId: { type: 'string', description: '站点ID' },
        pageId: { type: 'string', description: '页面ID' },
        actionId: { type: 'string', description: '操作ID，如 openCreateProjectModal' },
        params: { type: 'object', description: '操作所需参数' },
        userConfirmed: { type: 'boolean', description: '用户是否已确认执行，默认 false' },
      },
      required: ['siteId', 'pageId', 'actionId'],
    },
  },
}

export async function executeRegisteredAction(
  params: {
    siteId: string
    pageId: string
    actionId: string
    params?: Record<string, unknown>
    userConfirmed?: boolean
  },
  pageCapabilityModel: Model<PageCapabilityDocument>,
  onEvent: (event: TBotSSEEvent) => void,
): Promise<string> {
  const cap = await pageCapabilityModel
    .findOne({ siteId: params.siteId, pageId: params.pageId })
    .lean()

  let action: any = null
  if (cap?.actions) {
    action = (cap.actions as any[]).find((a) => a.actionId === params.actionId)
  }
  if (!action && cap?.sections) {
    for (const section of cap.sections as any[]) {
      if (section.actions) {
        action = section.actions.find((a: any) => a.actionId === params.actionId)
        if (action) break
      }
    }
  }

  if (!action) {
    return JSON.stringify({ error: `动作 ${params.actionId} 未在页面 ${params.pageId} 中注册` })
  }

  if (!params.userConfirmed) {
    let summary = `即将执行操作：${action.label}`
    if (action.confirmTemplate) {
      summary = action.confirmTemplate
      const actionParams = params.params || {}
      for (const [k, v] of Object.entries(actionParams)) {
        summary = summary.replace(`{{${k}}}`, String(v))
      }
    }

    onEvent({
      type: EBotSSEType.CONFIRM_ACTION,
      actionId: params.actionId,
      params: params.params || {},
      summary,
      riskLevel: action.riskLevel,
      pageId: params.pageId,
    })

    return JSON.stringify({
      status: 'awaiting_confirmation',
      summary,
      actionId: params.actionId,
      riskLevel: action.riskLevel,
    })
  }

  return JSON.stringify({
    status: 'dispatched',
    actionId: params.actionId,
    message: `操作 ${action.label} 已发送给前端执行`,
  })
}
