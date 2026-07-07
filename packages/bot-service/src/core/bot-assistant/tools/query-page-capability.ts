import OpenAI from 'openai'
import { Model } from 'mongoose'
import { PageCapability, PageCapabilityDocument } from '../../../db/page-capability.schema'

export const queryPageCapabilityTool: OpenAI.Chat.ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'query_page_capability',
    description: '查询指定页面的能力清单，包括可用操作、字段说明、常见错误和FAQ。当用户询问页面操作或功能时调用。',
    parameters: {
      type: 'object',
      properties: {
        siteId: { type: 'string', description: '站点ID' },
        pageId: { type: 'string', description: '页面ID，如 workbench, project-list 等' },
      },
      required: ['siteId', 'pageId'],
    },
  },
}

export async function executeQueryPageCapability(
  params: { siteId: string; pageId: string },
  pageCapabilityModel: Model<PageCapabilityDocument>,
): Promise<string> {
  const cap = await pageCapabilityModel
    .findOne({ siteId: params.siteId, pageId: params.pageId })
    .lean()

  if (!cap) {
    return JSON.stringify({ error: `页面 ${params.pageId} 的能力信息未找到` })
  }

  return JSON.stringify({
    pageId: cap.pageId,
    title: cap.title,
    goal: cap.goal,
    businessFlow: cap.businessFlow,
    actions: cap.actions,
    sections: cap.sections,
    commonErrors: cap.commonErrors,
    faq: cap.faq,
  })
}
