import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'

export type PageCapabilityDocument = PageCapability & Document

@Schema({ timestamps: true, collection: 'bot_page_capabilities' })
export class PageCapability {
  @Prop({ required: true })
  siteId: string

  @Prop({ required: true })
  pageId: string

  @Prop({ required: true })
  title: string

  @Prop()
  route: string

  @Prop()
  goal: string

  @Prop()
  businessFlow: string

  @Prop({ type: [String], default: ['all'] })
  roles: string[]

  @Prop({ type: Object })
  sections: unknown[]

  @Prop({ type: Object })
  actions: unknown[]

  @Prop({ type: Object })
  requiredFields: unknown[]

  @Prop({ type: Object })
  commonErrors: unknown[]

  @Prop({ type: [String], default: [] })
  faq: string[]

  @Prop({ default: 'draft', enum: ['draft', 'approved', 'deprecated'] })
  status: string
}

export const PageCapabilitySchema = SchemaFactory.createForClass(PageCapability)
PageCapabilitySchema.index({ siteId: 1, pageId: 1 }, { unique: true })
