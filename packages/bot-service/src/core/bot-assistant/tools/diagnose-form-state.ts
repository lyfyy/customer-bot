import OpenAI from 'openai'
import { Model } from 'mongoose'
import { PageCapability, PageCapabilityDocument } from '../../../db/page-capability.schema'

export const diagnoseFormStateTool: OpenAI.Chat.ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'diagnose_form_state',
    description: '诊断当前表单状态，分析字段缺失和校验错误，给出修复建议。当用户表单有问题或无法提交时调用。',
    parameters: {
      type: 'object',
      properties: {
        siteId: { type: 'string', description: '站点ID' },
        pageId: { type: 'string', description: '页面ID' },
        formState: { type: 'object', description: '当前表单状态，key-value 格式' },
        validationErrors: { type: 'object', description: '校验错误，key 为字段名，value 为错误信息' },
      },
      required: ['siteId', 'pageId'],
    },
  },
}

export async function executeDiagnoseFormState(
  params: {
    siteId: string
    pageId: string
    formState?: Record<string, unknown>
    validationErrors?: Record<string, string>
  },
  pageCapabilityModel: Model<PageCapabilityDocument>,
): Promise<string> {
  const cap = await pageCapabilityModel
    .findOne({ siteId: params.siteId, pageId: params.pageId })
    .lean()

  const diagnosis: {
    missingFields: string[]
    validationIssues: Array<{ field: string; error: string }>
    suggestions: string[]
  } = {
    missingFields: [],
    validationIssues: [],
    suggestions: [],
  }

  if (params.validationErrors) {
    for (const [field, error] of Object.entries(params.validationErrors)) {
      diagnosis.validationIssues.push({ field, error })
    }
  }

  if (cap?.requiredFields) {
    const required = cap.requiredFields as any[]
    for (const field of required) {
      if (field.required && !params.formState?.[field.key]) {
        diagnosis.missingFields.push(`${field.label}（${field.key}）`)
      }
    }
  }

  if (diagnosis.missingFields.length > 0) {
    diagnosis.suggestions.push(`请填写以下必填字段：${diagnosis.missingFields.join('、')}`)
  }
  if (diagnosis.validationIssues.length > 0) {
    diagnosis.suggestions.push('请修复校验错误后重试')
  }
  if (diagnosis.missingFields.length === 0 && diagnosis.validationIssues.length === 0) {
    diagnosis.suggestions.push('表单状态正常，可以提交')
  }

  return JSON.stringify(diagnosis)
}
