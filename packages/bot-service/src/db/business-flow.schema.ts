import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'

export type BusinessFlowDocument = BusinessFlow & Document

@Schema({ timestamps: true, collection: 'bot_business_flows' })
export class BusinessFlow {
  @Prop({ required: true, unique: true })
  siteId: string

  @Prop({ type: Object, default: [] })
  flows: Array<{
    flowId: string
    title: string
    description: string
    roles: string[]
    steps: Array<{
      step: number
      pageId: string
      action?: string
      section?: string
      title: string
      detail: string
      nextCondition?: string
      condition?: string
      alternative?: string
    }>
  }>
}

export const BusinessFlowSchema = SchemaFactory.createForClass(BusinessFlow)
