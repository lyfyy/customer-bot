import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'

export type MessageDocument = BotMessage & Document

@Schema({ timestamps: true, collection: 'bot_messages' })
export class BotMessage {
  @Prop({ required: true })
  sessionId: string

  @Prop({ required: true, enum: ['user', 'assistant', 'system'] })
  role: string

  @Prop({ required: true })
  content: string

  @Prop({ type: Object })
  pageContext: Record<string, unknown>
}

export const MessageSchema = SchemaFactory.createForClass(BotMessage)
MessageSchema.index({ sessionId: 1, createdAt: 1 })
