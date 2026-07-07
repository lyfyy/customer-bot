import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { PageCapability, PageCapabilityDocument } from '../../db/page-capability.schema'
import { IPageCapability } from '@bot/shared'

@Injectable()
export class RegistryService {
  constructor(
    @InjectModel(PageCapability.name)
    private pageCapabilityModel: Model<PageCapabilityDocument>,
  ) {}

  async upsertCapability(data: IPageCapability): Promise<any> {
    return this.pageCapabilityModel.findOneAndUpdate(
      { siteId: data.siteId, pageId: data.pageId },
      data,
      { upsert: true, new: true },
    )
  }

  async bulkUpsert(items: IPageCapability[]): Promise<void> {
    for (const item of items) {
      await this.upsertCapability(item)
    }
  }

  async list(siteId: string): Promise<any[]> {
    return this.pageCapabilityModel.find({ siteId }).lean()
  }

  async get(siteId: string, pageId: string): Promise<any> {
    return this.pageCapabilityModel.findOne({ siteId, pageId }).lean()
  }

  async delete(siteId: string, pageId: string): Promise<void> {
    await this.pageCapabilityModel.deleteOne({ siteId, pageId })
  }
}
