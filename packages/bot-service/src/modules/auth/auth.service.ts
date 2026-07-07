import { Injectable, UnauthorizedException } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { nanoid } from 'nanoid'
import { Site, SiteDocument } from '../../db/site.schema'
import { BotSession, SessionDocument } from '../../db/session.schema'

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(Site.name) private siteModel: Model<SiteDocument>,
    @InjectModel(BotSession.name) private sessionModel: Model<SessionDocument>,
    private jwtService: JwtService,
  ) {}

  async authenticate(
    siteId: string,
    token: string,
    userId?: string,
    roles?: string[],
  ): Promise<{ sessionToken: string; sessionId: string }> {
    const site = await this.siteModel.findOne({ siteId, active: true })
    if (!site) throw new UnauthorizedException('站点不存在或已禁用')

    const valid = await bcrypt.compare(token, site.tokenHash)
    if (!valid) throw new UnauthorizedException('站点 token 无效')

    const sessionId = nanoid()
    await this.sessionModel.create({
      sessionId,
      siteId,
      userId,
      roles: roles || [],
      lastActiveAt: new Date(),
    })

    const sessionToken = this.jwtService.sign({ sessionId, siteId, userId, roles })
    return { sessionToken, sessionId }
  }

  async verifySession(token: string): Promise<{ sessionId: string; siteId: string; userId: string }> {
    try {
      const payload = this.jwtService.verify(token)
      return payload
    } catch {
      throw new UnauthorizedException('会话 token 无效或已过期')
    }
  }

  async createSite(siteId: string, name: string, token: string, allowedOrigins: string[]): Promise<void> {
    const tokenHash = await bcrypt.hash(token, 10)
    await this.siteModel.findOneAndUpdate(
      { siteId },
      { siteId, name, tokenHash, allowedOrigins, active: true },
      { upsert: true, new: true },
    )
  }
}
