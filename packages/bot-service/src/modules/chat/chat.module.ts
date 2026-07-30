import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { ChatController } from './chat.controller'
import { ChatService } from './chat.service'
import { BotMessage, MessageSchema } from '../../db/message.schema'
import { BotSession, SessionSchema } from '../../db/session.schema'
import { PageCapability, PageCapabilitySchema } from '../../db/page-capability.schema'
import { AuditLog, AuditLogSchema } from '../../db/audit-log.schema'
import { KnowledgeChunk, KnowledgeChunkSchema } from '../../db/knowledge.schema'
import { BusinessFlow, BusinessFlowSchema } from '../../db/business-flow.schema'
import { RedisService } from '../../common/redis.service'

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BotMessage.name, schema: MessageSchema },
      { name: BotSession.name, schema: SessionSchema },
      { name: PageCapability.name, schema: PageCapabilitySchema },
      { name: AuditLog.name, schema: AuditLogSchema },
      { name: KnowledgeChunk.name, schema: KnowledgeChunkSchema },
      { name: BusinessFlow.name, schema: BusinessFlowSchema },
    ]),
  ],
  controllers: [ChatController],
  providers: [ChatService, RedisService],
})
export class ChatModule {}
