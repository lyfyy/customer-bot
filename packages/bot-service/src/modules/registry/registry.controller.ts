import { Controller, Get, Post, Delete, Body, Query, Param } from '@nestjs/common'
import { RegistryService } from './registry.service'
import { IPageCapability } from '@bot/shared'

@Controller('bot/registry')
export class RegistryController {
  constructor(private registryService: RegistryService) {}

  @Get('capabilities')
  async list(@Query('siteId') siteId: string) {
    const data = await this.registryService.list(siteId)
    return { code: 0, data }
  }

  @Get('capabilities/:pageId')
  async get(@Query('siteId') siteId: string, @Param('pageId') pageId: string) {
    const data = await this.registryService.get(siteId, pageId)
    return { code: 0, data }
  }

  @Post('capabilities')
  async upsert(@Body() body: IPageCapability) {
    const data = await this.registryService.upsertCapability(body)
    return { code: 0, data }
  }

  @Post('capabilities/bulk')
  async bulkUpsert(@Body() body: { items: IPageCapability[] }) {
    await this.registryService.bulkUpsert(body.items)
    return { code: 0, message: `已导入 ${body.items.length} 条页面能力` }
  }

  @Delete('capabilities/:pageId')
  async delete(@Query('siteId') siteId: string, @Param('pageId') pageId: string) {
    await this.registryService.delete(siteId, pageId)
    return { code: 0, message: '已删除' }
  }
}
