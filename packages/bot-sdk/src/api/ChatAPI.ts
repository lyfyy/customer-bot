import { IPageContext } from '../core/ContextStore'

export interface IChatMessagePayload {
  sessionId: string
  siteId: string
  userId?: string
  message: string
  pageContext?: IPageContext
}

export class ChatAPI {
  constructor(private apiBase: string) {}

  async createMessage(payload: IChatMessagePayload): Promise<{ code: string }> {
    const res = await fetch(`${this.apiBase}/bot/chat/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error(`Create message failed: ${res.status}`)
    const json = await res.json()
    return json.data
  }

  getReplyUrl(code: string): string {
    return `${this.apiBase}/bot/chat/reply?code=${code}`
  }
}
