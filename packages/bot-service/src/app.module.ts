import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'
import { JwtModule } from '@nestjs/jwt'
import { AuthModule } from './modules/auth/auth.module'
import { ChatModule } from './modules/chat/chat.module'
import { RegistryModule } from './modules/registry/registry.module'
import { KnowledgeModule } from './modules/knowledge/knowledge.module'

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGO_URI || 'mongodb://localhost:27017/customer-bot'),
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET || 'bot-secret',
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    }),
    AuthModule,
    ChatModule,
    RegistryModule,
    KnowledgeModule,
  ],
})
export class AppModule {}
