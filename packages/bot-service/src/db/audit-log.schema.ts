import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'

export type AuditLogDocument = AuditLog & Document

@Schema({ timestamps: true, collection: 'bot_audit_logs' })
export class AuditLog {
  @Prop({ required: true })
  sessionId: string

  @Prop({ required: true })
  siteId: string

  @Prop()
  userId: string

  @Prop()
  pageId: string

  @Prop({ required: true })
  actionId: string

  @Prop({ type: Object })
  params: Record<string, unknown>

  @Prop({ type: Object })
  result: Record<string, unknown>

  @Prop({ default: 'pending', enum: ['pending', 'confirmed', 'executed', 'failed'] })
  status: string
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog)
