import 'reflect-metadata'
import * as fs from 'fs'
import * as path from 'path'
import * as dotenv from 'dotenv'
import mongoose from 'mongoose'
import { KnowledgeChunkSchema } from '../db/knowledge.schema'
import { QWEN } from '../core/llm/qwen'
import { createQwenOptions, getBailianConfig } from '../config/bailian.config'
import { nanoid } from 'nanoid'

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') })

const SITE_ID = process.argv[2] || 'ai-studio-chat'
const KB_DIR = process.argv[3] || path.resolve(__dirname, '../../../../docs/bot-docs/knowledge-base')

function splitMarkdown(content: string): Array<{ heading: string; body: string }> {
  const chunks: Array<{ heading: string; body: string }> = []
  const lines = content.split('\n')
  let currentHeading = ''
  let currentBody: string[] = []

  for (const line of lines) {
    if (/^#{1,3} /.test(line)) {
      if (currentBody.length > 0 && currentBody.join('\n').trim().length > 20) {
        chunks.push({ heading: currentHeading, body: currentBody.join('\n').trim() })
      }
      currentHeading = line.replace(/^#{1,3} /, '').trim()
      currentBody = []
    } else {
      currentBody.push(line)
    }
  }
  if (currentBody.length > 0 && currentBody.join('\n').trim().length > 20) {
    chunks.push({ heading: currentHeading, body: currentBody.join('\n').trim() })
  }
  return chunks
}

async function main() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/customer-bot'
  await mongoose.connect(mongoUri)
  console.log('Connected to MongoDB')

  const KnowledgeChunk = mongoose.model('KnowledgeChunk', KnowledgeChunkSchema, 'bot_knowledge_chunks')
  const qwen = new QWEN(createQwenOptions())
  const { embeddingModel } = getBailianConfig()

  const files = fs.readdirSync(KB_DIR).filter((f) => f.endsWith('.md'))
  console.log(`Found ${files.length} knowledge base files`)

  for (const file of files) {
    const filePath = path.join(KB_DIR, file)
    const content = fs.readFileSync(filePath, 'utf-8')
    const docTitle = file.replace('.md', '')
    const docId = nanoid()

    await KnowledgeChunk.deleteMany({ siteId: SITE_ID, source: file })

    const chunks = splitMarkdown(content)
    console.log(`\nProcessing ${file}: ${chunks.length} chunks`)

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i]
      const text = chunk.heading ? `${chunk.heading}\n${chunk.body}` : chunk.body

      try {
        console.log(`  Embedding chunk ${i + 1}/${chunks.length}: ${chunk.heading || '(no heading)'}`)
        const embedding = await qwen.embedText(text, embeddingModel)
        await KnowledgeChunk.create({
          siteId: SITE_ID,
          docId,
          title: chunk.heading || docTitle,
          content: text,
          embedding,
          source: file,
          chunkIndex: i,
        })
        console.log(`  ✓ Chunk ${i + 1} embedded`)
        await new Promise((resolve) => setTimeout(resolve, 200))
      } catch (err) {
        console.error(`  ✗ Failed chunk ${i + 1}:`, err)
      }
    }
  }

  console.log('\nKnowledge base seeding completed!')
  await mongoose.disconnect()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
