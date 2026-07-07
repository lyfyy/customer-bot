import 'reflect-metadata'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'
import mongoose from 'mongoose'
import { PageCapabilitySchema } from '../db/page-capability.schema'

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') })

const SITE_ID = process.argv[2] || 'ai-studio-chat'
const DATA_DIR = process.argv[3] || path.resolve(__dirname, '../../../../docs/bot-docs/page-capabilities')

async function main() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/customer-bot'
  await mongoose.connect(mongoUri)
  console.log('Connected to MongoDB')

  const PageCapability = mongoose.model('PageCapability', PageCapabilitySchema, 'bot_page_capabilities')

  const files = fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.json'))
  console.log(`Found ${files.length} page capability files`)

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file)
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'))

    const item = { ...data, siteId: SITE_ID }

    await PageCapability.findOneAndUpdate(
      { siteId: SITE_ID, pageId: data.pageId },
      item,
      { upsert: true, new: true },
    )
    console.log(`  ✓ Upserted page capability: ${data.pageId}`)
  }

  const flowsPath = path.resolve(__dirname, '../../../../docs/bot-docs/business-flows/main-flows.json')
  if (fs.existsSync(flowsPath)) {
    console.log('\nSeeding business flows...')
    const flowData = JSON.parse(fs.readFileSync(flowsPath, 'utf-8'))
    const BusinessFlowModel = mongoose.model(
      'BusinessFlow',
      new mongoose.Schema({ siteId: String, flows: mongoose.Schema.Types.Mixed }),
      'bot_business_flows',
    )
    await BusinessFlowModel.findOneAndUpdate(
      { siteId: SITE_ID },
      { siteId: SITE_ID, flows: flowData.flows },
      { upsert: true },
    )
    console.log(`  ✓ Upserted ${flowData.flows?.length || 0} business flows`)
  }

  console.log('\nSeed completed!')
  await mongoose.disconnect()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
