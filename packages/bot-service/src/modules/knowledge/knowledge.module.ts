import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { KnowledgeController } from './knowledge.controller'
import { KnowledgeService } from './knowledge.service'
import { KnowledgeChunk, KnowledgeChunkSchema } from '../../db/knowledge.schema'

@Module({
  imports: [
    MongooseModule.forFeature([{ name: KnowledgeChunk.name, schema: KnowledgeChunkSchema }]),
  ],
  controllers: [KnowledgeController],
  providers: [KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}
