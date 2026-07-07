import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'

export type SessionDocument = BotSession & Document

@Schema({ timestamps: true, collection: 'bot_sessions' })
export class BotSession {
  @Prop({ required: true, unique: true })
  sessionId: string

  @Prop({ required: true })
  siteId: string

  @Prop()
  userId: string

  @Prop({ type: [String], default: [] })
  roles: string[]

  @Prop({ default: Date.now })
  lastActiveAt: Date
}

export const SessionSchema = SchemaFactory.createForClass(BotSession)
