import OpenAI from 'openai'
import { Model } from 'mongoose'
import { BusinessFlowDocument } from '../../../db/business-flow.schema'

export const queryBusinessFlowTool: OpenAI.Chat.ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'query_business_flow',
    description:
      '查询包含当前页面的所有业务流程，用于回答「下一步做什么」「我现在在哪一步」「完整流程是什么」。根据当前 pageId 查找所属流程并返回当前位置和后续步骤。',
    parameters: {
      type: 'object',
      properties: {
        siteId: { type: 'string', description: '站点ID' },
        currentPageId: {
          type: 'string',
          description: '用户当前所在页面的 pageId，用于定位在流程中的位置',
        },
      },
      required: ['siteId', 'currentPageId'],
    },
  },
}

export async function executeQueryBusinessFlow(
  params: { siteId: string; currentPageId: string },
  businessFlowModel: Model<BusinessFlowDocument>,
): Promise<string> {
  const doc = await businessFlowModel.findOne({ siteId: params.siteId }).lean()

  if (!doc || !doc.flows || doc.flows.length === 0) {
    return JSON.stringify({
      message: '该站点暂无业务流程数据',
      flows: [],
    })
  }

  // 找出所有包含当前 pageId 的流程
  const relevantFlows = doc.flows
    .filter((flow) => flow.steps.some((s) => s.pageId === params.currentPageId))
    .map((flow) => {
      // 找到当前步骤在流程中的位置
      const currentStepIndex = flow.steps.findIndex((s) => s.pageId === params.currentPageId)
      const currentStep = flow.steps[currentStepIndex]

      return {
        flowId: flow.flowId,
        title: flow.title,
        description: flow.description,
        currentStep: {
          step: currentStep?.step,
          pageId: currentStep?.pageId,
          title: currentStep?.title,
          detail: currentStep?.detail,
        },
        previousStep: currentStepIndex > 0 ? {
          step: flow.steps[currentStepIndex - 1]?.step,
          title: flow.steps[currentStepIndex - 1]?.title,
          pageId: flow.steps[currentStepIndex - 1]?.pageId,
        } : null,
        nextStep: currentStepIndex < flow.steps.length - 1 ? {
          step: flow.steps[currentStepIndex + 1]?.step,
          title: flow.steps[currentStepIndex + 1]?.title,
          pageId: flow.steps[currentStepIndex + 1]?.pageId,
          detail: flow.steps[currentStepIndex + 1]?.detail,
          nextCondition: flow.steps[currentStepIndex + 1]?.nextCondition,
        } : null,
        totalSteps: flow.steps.length,
        allSteps: flow.steps.map((s) => ({
          step: s.step,
          pageId: s.pageId,
          title: s.title,
          isCurrent: s.pageId === params.currentPageId,
        })),
      }
    })

  if (relevantFlows.length === 0) {
    return JSON.stringify({
      message: `当前页面 ${params.currentPageId} 不在任何业务流程中`,
      flows: [],
    })
  }

  return JSON.stringify({
    currentPageId: params.currentPageId,
    flows: relevantFlows,
  })
}
