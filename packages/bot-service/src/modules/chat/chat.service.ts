import { Injectable, Logger } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { BotMessage, MessageDocument } from '../../db/message.schema'
import { BotSession, SessionDocument } from '../../db/session.schema'
import { PageCapability, PageCapabilityDocument } from '../../db/page-capability.schema'
import { KnowledgeChunk, KnowledgeChunkDocument } from '../../db/knowledge.schema'
import { BusinessFlow, BusinessFlowDocument } from '../../db/business-flow.schema'
import { BotAssistant } from '../../core/bot-assistant/BotAssistant'
import { Retriever } from '../../core/rag/retriever'
import { TBotSSEEvent, EBotSSEType, IBotPageContext } from '@bot/shared'

@Injectable()
export class ChatService {
  private logger = new Logger('ChatService')

  constructor(
    @InjectModel(BotMessage.name) private messageModel: Model<MessageDocument>,
    @InjectModel(BotSession.name) private sessionModel: Model<SessionDocument>,
    @InjectModel(PageCapability.name) private pageCapabilityModel: Model<PageCapabilityDocument>,
    @InjectModel(KnowledgeChunk.name) private knowledgeChunkModel: Model<KnowledgeChunkDocument>,
    @InjectModel(BusinessFlow.name) private businessFlowModel: Model<BusinessFlowDocument>,
  ) {}

  async processChatMessage(data: {
    sessionId: string
    sessionToken?: string
    siteId: string
    userId?: string
    message: string
    pageContext?: IBotPageContext
  }): Promise<void> {
    return new Promise(() => {})
  }

  async chat(
    input: {
      sessionId: string
      siteId: string
      userId?: string
      message: string
      pageContext?: IBotPageContext
    },
    onEvent: (event: TBotSSEEvent) => void,
  ): Promise<void> {
    const { sessionId, siteId, userId, message, pageContext } = input

    await this.sessionModel.findOneAndUpdate(
      { sessionId },
      { lastActiveAt: new Date() },
    )

    const history = await this.messageModel
      .find({ sessionId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean()

    const historyFormatted = history.reverse().map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }))

    await this.messageModel.create({
      sessionId,
      role: 'user',
      content: message,
      pageContext,
    })

    let fullReply = ''

    const retriever = new Retriever(this.knowledgeChunkModel)
    const assistant = new BotAssistant(this.pageCapabilityModel, this.businessFlowModel, retriever)

    await assistant.chat(
      { sessionId, siteId, userId, message, pageContext, history: historyFormatted },
      (event) => {
        if (event.type === EBotSSEType.TEXT) {
          fullReply += event.text
        }
        onEvent(event)
      },
    )

    if (fullReply) {
      await this.messageModel.create({
        sessionId,
        role: 'assistant',
        content: fullReply,
        pageContext,
      })
    }
  }
}
