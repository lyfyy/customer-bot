import { Controller, Post, Get, Body, Query, Sse, Logger, HttpCode } from '@nestjs/common'
import { Observable } from 'rxjs'
import { nanoid } from 'nanoid'
import { ChatService } from './chat.service'
import { RedisService } from '../../common/redis.service'
import { EBotSSEType, TBotSSEEvent, IBotPageContext } from '@bot/shared'

const BOT_CODE_TTL = 60 * 5

@Controller('bot/chat')
export class ChatController {
  private logger = new Logger('ChatController')

  constructor(
    private chatService: ChatService,
    private redisService: RedisService,
  ) {}

  @Post('message')
  @HttpCode(200)
  async createMessage(
    @Body()
    body: {
      sessionId: string
      siteId: string
      userId?: string
      message: string
      pageContext?: IBotPageContext
    },
  ) {
    const code = nanoid()
    await this.redisService.set(
      `BOT_CODE:${code}`,
      JSON.stringify(body),
      BOT_CODE_TTL,
    )
    return { code: 0, data: { code } }
  }

  @Sse('reply')
  async reply(@Query('code') code: string): Promise<Observable<MessageEvent>> {
    const raw = await this.redisService.get(`BOT_CODE:${code}`)
    if (!raw) {
      return new Observable<MessageEvent>((sub) => {
        sub.next({
          data: { type: EBotSSEType.ERROR, message: '无效的 code，请重新发起对话' },
        } as MessageEvent)
        sub.complete()
      })
    }

    const chatData = JSON.parse(raw)
    await this.redisService.del(`BOT_CODE:${code}`)

    return new Observable<MessageEvent>((subscriber) => {
      let timer: ReturnType<typeof setInterval> | null = null

      const HEARTBEAT_INTERVAL = 3000
      timer = setInterval(() => {
        if (subscriber.closed) {
          clearInterval(timer!)
          return
        }
        subscriber.next({ data: { type: EBotSSEType.HEARTBEAT } } as MessageEvent)
      }, HEARTBEAT_INTERVAL)

      this.chatService
        .chat(chatData, (event: TBotSSEEvent) => {
          if (!subscriber.closed) {
            subscriber.next({ data: event } as MessageEvent)
          }
        })
        .then(async () => {
          clearInterval(timer!)
          this.logger.log(`[${code}] Chat completed`)
          await new Promise((resolve) => setTimeout(resolve, 1000 * 60 * 5))
          if (!subscriber.closed) subscriber.complete()
        })
        .catch((err) => {
          clearInterval(timer!)
          this.logger.error(`[${code}] Chat error`, err)
          if (!subscriber.closed) {
            subscriber.next({
              data: { type: EBotSSEType.ERROR, message: String(err) },
            } as MessageEvent)
            subscriber.complete()
          }
        })

      return () => {
        clearInterval(timer!)
      }
    })
  }

  @Get('history')
  async getHistory(@Query('sessionId') sessionId: string) {
    return { code: 0, data: [] }
  }
}
