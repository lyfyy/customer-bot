import { Controller, Get, Post, Delete, Body, Query } from '@nestjs/common'
import { KnowledgeService } from './knowledge.service'

@Controller('bot/knowledge')
export class KnowledgeController {
  constructor(private knowledgeService: KnowledgeService) {}

  @Get()
  async list(@Query('siteId') siteId: string) {
    const data = await this.knowledgeService.list(siteId)
    return { code: 0, data }
  }

  @Post('ingest')
  async ingest(
    @Body() body: { siteId: string; title: string; content: string; source?: string },
  ) {
    const count = await this.knowledgeService.ingestMarkdown(
      body.siteId,
      body.title,
      body.content,
      body.source,
    )
    return { code: 0, message: `已向量化并入库 ${count} 个文本块` }
  }

  @Delete()
  async delete(@Query('siteId') siteId: string, @Query('source') source: string) {
    await this.knowledgeService.deleteBySource(siteId, source)
    return { code: 0, message: '已删除' }
  }
}
