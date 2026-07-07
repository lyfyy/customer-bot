export class AuthAPI {
  constructor(private apiBase: string) {}

  async getSessionToken(params: {
    siteId: string
    token: string
    userId?: string
    roles?: string[]
  }): Promise<{ sessionToken: string; sessionId: string }> {
    const res = await fetch(`${this.apiBase}/bot/auth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    if (!res.ok) throw new Error(`Auth failed: ${res.status}`)
    const json = await res.json()
    return json.data
  }
}
