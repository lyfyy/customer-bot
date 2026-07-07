import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { RegistryController } from './registry.controller'
import { RegistryService } from './registry.service'
import { PageCapability, PageCapabilitySchema } from '../../db/page-capability.schema'

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PageCapability.name, schema: PageCapabilitySchema }]),
  ],
  controllers: [RegistryController],
  providers: [RegistryService],
  exports: [RegistryService],
})
export class RegistryModule {}
