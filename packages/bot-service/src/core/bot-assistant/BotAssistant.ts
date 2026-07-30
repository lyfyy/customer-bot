import { Logger } from '@nestjs/common'
import { Model } from 'mongoose'
import { QWEN, ERole, IPrompt } from '../llm/qwen'
import { Retriever } from '../rag/retriever'
import { PageCapabilityDocument } from '../../db/page-capability.schema'
import { BusinessFlowDocument } from '../../db/business-flow.schema'
import { EBotSSEType, TBotSSEEvent, EBotIntentType, IBotPageContext } from '@bot/shared'
import { createQwenOptions, getBailianConfig } from '../../config/bailian.config'
import {
  queryPageCapabilityTool,
  executeQueryPageCapability,
} from './tools/query-page-capability'
import {
  searchKnowledgeBaseTool,
  executeSearchKnowledgeBase,
} from './tools/search-knowledge-base'
import {
  diagnoseFormStateTool,
  executeDiagnoseFormState,
} from './tools/diagnose-form-state'
import {
  executeRegisteredActionTool,
  executeRegisteredAction,
} from './tools/execute-registered-action'
import {
  queryBusinessFlowTool,
  executeQueryBusinessFlow,
} from './tools/query-business-flow'
import {
  generateTourStepsTool,
  executeGenerateTourSteps,
} from './tools/generate-tour-steps'
import {
  SYSTEM_PROMPT,
  INTENT_RECOGNITION_PROMPT,
} from './prompts/system'

const TOOLS = [
  queryPageCapabilityTool,
  searchKnowledgeBaseTool,
  diagnoseFormStateTool,
  executeRegisteredActionTool,
  queryBusinessFlowTool,
  generateTourStepsTool,
]

export interface IBotChatInput {
  sessionId: string
  siteId: string
  userId?: string
  message: string
  pageContext?: IBotPageContext
  history?: Array<{ role: 'user' | 'assistant'; content: string }>
}

export class BotAssistant {
  MAX_CHAT_ITERATION = 20
  logger = new Logger('BotAssistant')

  private qwen: QWEN
  private pageCapabilityModel: Model<PageCapabilityDocument>
  private businessFlowModel: Model<BusinessFlowDocument>
  private retriever: Retriever

  constructor(
    pageCapabilityModel: Model<PageCapabilityDocument>,
    businessFlowModel: Model<BusinessFlowDocument>,
    retriever: Retriever,
  ) {
    this.pageCapabilityModel = pageCapabilityModel
    this.businessFlowModel = businessFlowModel
    this.retriever = retriever
    this.qwen = new QWEN(createQwenOptions())
  }

  async chat(
    input: IBotChatInput,
    onEvent: (event: TBotSSEEvent) => void,
  ): Promise<void> {
    const { sessionId, siteId, message, pageContext, history = [] } = input
    const modelName = getBailianConfig().chatModel

    const intentType = await this.recognizeIntent(message, pageContext?.pageId || '', modelName)
    this.logger.log(`[${sessionId}] Intent: ${intentType}`)

    if (intentType === EBotIntentType.TRANSFER_HUMAN) {
      onEvent({ type: EBotSSEType.TEXT, text: '正在为您转接人工客服，请稍候...' })
      onEvent({ type: EBotSSEType.COMPLETED })
      return
    }

    // 预检：用户消息包含 Tour 关键词时，直接调 generate_tour_steps
    const tourKeywords = ['引导', '带我走', '演示', '一步步', '带我过', 'tour', 'guide']
    const shouldTour = tourKeywords.some((kw) => message.toLowerCase().includes(kw.toLowerCase()))
    if (shouldTour) {
      // 清洗掉 tour 关键词，提取纯任务描述
      const cleanTask = message
        .replace(/引导我|带我走|演示一下|演示|一步步|带我过一遍|教我|怎么操作|如何操作/g, '')
        .trim()
      const tourResult = await executeGenerateTourSteps(
        { siteId, currentPageId: pageContext?.pageId, taskDescription: cleanTask || message },
        this.businessFlowModel,
        onEvent,
      )
      const parsed = JSON.parse(tourResult)
      if (parsed.success) {
        onEvent({ type: EBotSSEType.TEXT, text: `已启动「${parsed.flowTitle}」引导（共 ${parsed.totalSteps} 步），请在页面上跟随高亮提示操作。` })
        onEvent({ type: EBotSSEType.COMPLETED })
        return
      }
      // tour 失败则继续走正常 LLM 流程
      this.logger.warn(`[${sessionId}] Tour pre-check failed: ${tourResult.slice(0, 200)}`)
    }

    const contextSummary = this.buildContextSummary(pageContext)

    const messages: IPrompt[] = [
      { role: ERole.SYSTEM, text: SYSTEM_PROMPT },
      ...history.map((h) => ({ role: h.role as ERole, text: h.content })),
      {
        role: ERole.USER,
        text: `${contextSummary}\n\n用户问题：${message}`,
      },
    ]

    let iteration = 0

    while (iteration < this.MAX_CHAT_ITERATION) {
      iteration++
      this.logger.log(`[${sessionId}] Iteration ${iteration}`)

      if (iteration > 1) {
        onEvent({ type: EBotSSEType.THINKING, text: `正在处理（第 ${iteration} 轮）...` })
      }

      // 跟踪已发送的字符数，每次 onProgress 只 emit 新增的 delta
      let streamedLength = 0
      const result = await this.qwen.chatCompletion({
        modelName,
        prompts: messages,
        tools: TOOLS,
        completionParams: { temperature: 0.3 },
        onProgress: (r) => {
          const delta = r.text.slice(streamedLength)
          if (delta) {
            streamedLength = r.text.length
            onEvent({ type: EBotSSEType.TEXT, text: delta })
          }
        },
      })

      if (result.functions.length > 0) {
        const fn = result.functions[0]
        let fnArgs: Record<string, unknown> = {}
        try {
          fnArgs = JSON.parse(fn.arguments)
        } catch {
          this.logger.warn(`[${sessionId}] Failed to parse tool args: ${fn.arguments}`)
        }

        this.logger.log(`[${sessionId}] Tool call: ${fn.name}, args: ${fn.arguments}`)

        const assistantMsg: IPrompt = {
          role: ERole.ASSISTANT,
          text: null as any,
          tool_calls: result.message.tool_calls as any,
        }
        messages.push(assistantMsg)

        let toolResult = ''
        try {
          toolResult = await this.executeTool(fn.name, fnArgs, siteId, onEvent)
        } catch (err) {
          toolResult = JSON.stringify({ error: String(err) })
        }

        this.logger.log(`[${sessionId}] Tool result(${fn.name}): ${toolResult.slice(0, 300)}`)

        messages.push({
          role: ERole.TOOL,
          text: toolResult,
          tool_call_id: fn.toolCallId,
          name: fn.name,
        })
        continue
      }

      if (result.text) {
        onEvent({ type: EBotSSEType.COMPLETED })
        return
      }

      break
    }

    onEvent({ type: EBotSSEType.COMPLETED })
  }

  private async recognizeIntent(
    message: string,
    pageId: string,
    modelName: string,
  ): Promise<EBotIntentType> {
    const prompt = INTENT_RECOGNITION_PROMPT
      .replace('{message}', message)
      .replace('{pageId}', pageId || 'unknown')

    const result = await this.qwen.chatCompletion({
      modelName,
      prompts: [
        { role: ERole.SYSTEM, text: '你是意图识别助手，只返回意图类型名称，不返回其他内容。' },
        { role: ERole.USER, text: prompt },
      ],
      completionParams: { temperature: 0 },
    })

    const intent = result.text.trim() as EBotIntentType
    const valid = Object.values(EBotIntentType) as string[]
    return valid.includes(intent) ? (intent as EBotIntentType) : EBotIntentType.GENERAL_QA
  }

  private buildContextSummary(ctx?: IBotPageContext): string {
    if (!ctx) return ''
    const parts = [`【当前页面】pageId: ${ctx.pageId}`]
    if (ctx.pageTitle) parts.push(`页面名称: ${ctx.pageTitle}`)
    if (ctx.formState && Object.keys(ctx.formState).length > 0) {
      parts.push(`表单状态: ${JSON.stringify(ctx.formState)}`)
    }
    if (ctx.validationErrors && Object.keys(ctx.validationErrors).length > 0) {
      parts.push(`校验错误: ${JSON.stringify(ctx.validationErrors)}`)
    }
    if (ctx.availableActions?.length) {
      parts.push(`可用操作: ${ctx.availableActions.join(', ')}`)
    }
    return parts.join('\n')
  }

  private async executeTool(
    name: string,
    args: Record<string, unknown>,
    siteId: string,
    onEvent: (event: TBotSSEEvent) => void,
  ): Promise<string> {
    const argsWithSite = { ...args, siteId }

    switch (name) {
      case 'query_page_capability':
        return executeQueryPageCapability(
          argsWithSite as any,
          this.pageCapabilityModel,
        )
      case 'search_knowledge_base':
        return executeSearchKnowledgeBase(argsWithSite as any, this.retriever)
      case 'diagnose_form_state':
        return executeDiagnoseFormState(argsWithSite as any, this.pageCapabilityModel)
      case 'execute_registered_action':
        return executeRegisteredAction(argsWithSite as any, this.pageCapabilityModel, onEvent)
      case 'query_business_flow':
        return executeQueryBusinessFlow(argsWithSite as any, this.businessFlowModel)
      case 'generate_tour_steps':
        return executeGenerateTourSteps(argsWithSite as any, this.businessFlowModel, onEvent)
      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` })
    }
  }
}
