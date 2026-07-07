import { Controller, Post, Body, HttpCode } from '@nestjs/common'
import { AuthService } from './auth.service'

@Controller('bot/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('token')
  @HttpCode(200)
  async getToken(
    @Body() body: { siteId: string; token: string; userId?: string; roles?: string[] },
  ) {
    const result = await this.authService.authenticate(
      body.siteId,
      body.token,
      body.userId,
      body.roles,
    )
    return { code: 0, data: result }
  }

  @Post('site')
  @HttpCode(200)
  async createSite(
    @Body() body: { siteId: string; name: string; token: string; allowedOrigins: string[] },
  ) {
    await this.authService.createSite(body.siteId, body.name, body.token, body.allowedOrigins)
    return { code: 0, message: '站点创建/更新成功' }
  }
}
