export type SSEEventHandler = (data: unknown) => void
export type SSEErrorHandler = (err: Event) => void

export class SSEClient {
  private url: string
  private source: EventSource | null = null
  private onMessage: SSEEventHandler
  private onError?: SSEErrorHandler
  private reconnectDelay = 2000
  private maxReconnects = 3
  private reconnectCount = 0
  private closed = false

  constructor(url: string, onMessage: SSEEventHandler, onError?: SSEErrorHandler) {
    this.url = url
    this.onMessage = onMessage
    this.onError = onError
  }

  connect(): void {
    if (this.closed) return
    this.source = new EventSource(this.url)

    this.source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        this.onMessage(data)
      } catch {
        this.onMessage(event.data)
      }
    }

    this.source.onerror = (err) => {
      this.onError?.(err)
      if (!this.closed && this.reconnectCount < this.maxReconnects) {
        this.reconnectCount++
        setTimeout(() => this.connect(), this.reconnectDelay)
      }
    }
  }

  close(): void {
    this.closed = true
    this.source?.close()
    this.source = null
  }
}
