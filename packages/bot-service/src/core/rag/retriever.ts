import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { KnowledgeChunk, KnowledgeChunkDocument } from '../../db/knowledge.schema'
import { QWEN } from '../llm/qwen'
import { createQwenOptions, getBailianConfig } from '../../config/bailian.config'

@Injectable()
export class Retriever {
  private qwen: QWEN

  constructor(
    @InjectModel(KnowledgeChunk.name)
    private readonly chunkModel: Model<KnowledgeChunkDocument>,
  ) {
    this.qwen = new QWEN(createQwenOptions())
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0
    let dot = 0, normA = 0, normB = 0
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }
    if (normA === 0 || normB === 0) return 0
    return dot / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  async search(siteId: string, query: string, topK = 5): Promise<Array<{ title: string; content: string; score: number }>> {
    const queryEmbedding = await this.qwen.embedText(query, getBailianConfig().embeddingModel)
    const chunks = await this.chunkModel.find({ siteId }).select('title content embedding').lean()

    const scored = chunks
      .filter((c) => c.embedding?.length > 0)
      .map((c) => ({
        title: c.title,
        content: c.content,
        score: this.cosineSimilarity(queryEmbedding, c.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)

    return scored
  }
}
