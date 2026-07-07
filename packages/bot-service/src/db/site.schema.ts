import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'
import * as bcrypt from 'bcryptjs'

export type SiteDocument = Site & Document

@Schema({ timestamps: true, collection: 'bot_sites' })
export class Site {
  @Prop({ required: true, unique: true })
  siteId: string

  @Prop({ required: true })
  name: string

  @Prop({ required: true })
  tokenHash: string

  @Prop({ type: [String], default: [] })
  allowedOrigins: string[]

  @Prop({ default: true })
  active: boolean
}

export const SiteSchema = SchemaFactory.createForClass(Site)

SiteSchema.methods.verifyToken = async function (token: string) {
  return bcrypt.compare(token, this.tokenHash)
}
