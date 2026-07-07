import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import { NestExpressApplication } from '@nestjs/platform-express'
import { AppModule } from './app.module'
import * as dotenv from 'dotenv'
import * as path from 'path'

dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)

  app.enableCors({
    origin: async (origin, callback) => {
      if (!origin) return callback(null, true)
      callback(null, true)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  })

  // 提供 bot-sdk 构建产物作为静态文件，供各站点通过 <script> 或动态 import 引入
  const sdkDistPath = path.resolve(__dirname, '../../bot-sdk/dist')
  app.useStaticAssets(sdkDistPath, { prefix: '/sdk' })

  const port = process.env.PORT || 3001
  await app.listen(port)
  console.log(`Bot Service running on port ${port}`)
  console.log(`SDK available at: http://localhost:${port}/sdk/bot-sdk.umd.js`)
}

bootstrap()
