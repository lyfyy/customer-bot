import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { Document } from 'mongoose'

export type KnowledgeChunkDocument = KnowledgeChunk & Document

@Schema({ timestamps: true, collection: 'bot_knowledge_chunks' })
export class KnowledgeChunk {
  @Prop({ required: true })
  siteId: string

  @Prop({ required: true })
  docId: string

  @Prop({ required: true })
  title: string

  @Prop({ required: true })
  content: string

  @Prop({ type: [Number], default: [] })
  embedding: number[]

  @Prop()
  source: string

  @Prop({ default: 0 })
  chunkIndex: number
}

export const KnowledgeChunkSchema = SchemaFactory.createForClass(KnowledgeChunk)
KnowledgeChunkSchema.index({ siteId: 1, docId: 1 })
