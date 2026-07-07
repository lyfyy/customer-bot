import { Injectable, Logger } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { KnowledgeChunk, KnowledgeChunkDocument } from '../../db/knowledge.schema'
import { QWEN } from '../../core/llm/qwen'
import { createQwenOptions, getBailianConfig } from '../../config/bailian.config'
import { nanoid } from 'nanoid'

@Injectable()
export class KnowledgeService {
  private logger = new Logger('KnowledgeService')
  private qwen: QWEN

  constructor(
    @InjectModel(KnowledgeChunk.name)
    private chunkModel: Model<KnowledgeChunkDocument>,
  ) {
    this.qwen = new QWEN(createQwenOptions())
  }

  splitMarkdown(content: string): string[] {
    const sections = content.split(/^#{1,3} /m).filter(Boolean)
    return sections.map((s) => s.trim()).filter((s) => s.length > 20)
  }

  async ingestMarkdown(siteId: string, title: string, content: string, source?: string): Promise<number> {
    const docId = nanoid()
    const chunks = this.splitMarkdown(content)
    let inserted = 0

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]
      try {
        const embedding = await this.qwen.embedText(chunk, getBailianConfig().embeddingModel)
        await this.chunkModel.create({
          siteId,
          docId,
          title: `${title} - 第${i + 1}段`,
          content: chunk,
          embedding,
          source,
          chunkIndex: i,
        })
        inserted++
      } catch (err) {
        this.logger.error(`Embedding failed for chunk ${i}: ${err}`)
      }
    }
    return inserted
  }

  async deleteBySource(siteId: string, source: string): Promise<void> {
    await this.chunkModel.deleteMany({ siteId, source })
  }

  async list(siteId: string) {
    return this.chunkModel
      .find({ siteId })
      .select('docId title source chunkIndex createdAt')
      .lean()
  }
}
