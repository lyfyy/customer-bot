const SESSION_KEY_PREFIX = 'bot_session_'

export class SessionManager {
  private siteId: string

  constructor(siteId: string) {
    this.siteId = siteId
  }

  private get key() {
    return `${SESSION_KEY_PREFIX}${this.siteId}`
  }

  getSessionId(): string | null {
    try {
      return localStorage.getItem(this.key)
    } catch {
      return null
    }
  }

  setSessionId(sessionId: string): void {
    try {
      localStorage.setItem(this.key, sessionId)
    } catch {}
  }

  clearSession(): void {
    try {
      localStorage.removeItem(this.key)
    } catch {}
  }
}
