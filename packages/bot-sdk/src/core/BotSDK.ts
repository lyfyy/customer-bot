import { SessionManager } from './SessionManager'
import { ContextStore, IPageContext } from './ContextStore'
import { ActionRegistry, ActionHandler } from './ActionRegistry'
import { SSEClient } from './SSEClient'
import { AuthAPI } from '../api/AuthAPI'
import { ChatAPI } from '../api/ChatAPI'
import { ChatPanel } from '../ui/ChatPanel'
import { TourOverlay } from '../ui/TourOverlay'
import { STYLES } from '../ui/styles'
import { nanoid } from '../utils/nanoid'

export interface IBotSDKConfig {
  siteId: string
  token: string
  apiBase: string
  userProvider?: () => { userId?: string; userName?: string; roles?: string[] }
  theme?: { primaryColor?: string }
}

class BotSDKInstance {
  private config: IBotSDKConfig | null = null
  private sessionManager: SessionManager | null = null
  private contextStore: ContextStore = new ContextStore()
  private actionRegistry: ActionRegistry = new ActionRegistry()
  private authAPI: AuthAPI | null = null
  private chatAPI: ChatAPI | null = null
  private sessionId: string | null = null
  private panelInstance: ChatPanel | null = null
  private panelEl: HTMLElement | null = null
  private fabEl: HTMLElement | null = null
  private sseClient: SSEClient | null = null
  private tourOverlay: TourOverlay | null = null
  private currentMsgId: string | null = null
  private isProcessing = false

  init(config: IBotSDKConfig): void {
    this.config = config
    this.sessionManager = new SessionManager(config.siteId)
    this.authAPI = new AuthAPI(config.apiBase)
    this.chatAPI = new ChatAPI(config.apiBase)

    this.injectStyles()
    this.createWidget()
    this.restoreOrCreateSession()
  }

  updateContext(ctx: Partial<IPageContext>): void {
    this.contextStore.update(ctx)
  }

  registerAction(actionId: string, handler: ActionHandler): void {
    this.actionRegistry.register(actionId, handler)
  }

  open(): void {
    if (!this.panelEl) return
    this.panelEl.classList.remove('hidden')
    this.fabEl?.setAttribute('data-open', 'true')
  }

  close(): void {
    if (!this.panelEl) return
    this.panelEl.classList.add('hidden')
    this.fabEl?.removeAttribute('data-open')
  }

  private injectStyles(): void {
    if (document.getElementById('bot-sdk-styles')) return
    const style = document.createElement('style')
    style.id = 'bot-sdk-styles'
    style.textContent = STYLES
    document.head.appendChild(style)
  }

  private createWidget(): void {
    const wrapper = document.createElement('div')
    wrapper.className = 'bot-sdk-widget'

    this.panelEl = document.createElement('div')
    this.panelEl.className = 'bot-sdk-panel hidden'

    this.fabEl = document.createElement('button')
    this.fabEl.className = 'bot-sdk-fab'
    this.fabEl.innerHTML = '💬'
    this.fabEl.title = '智能客服'
    this.fabEl.addEventListener('click', () => {
      if (this.panelEl?.classList.contains('hidden')) {
        this.open()
      } else {
        this.close()
      }
    })

    this.panelInstance = new ChatPanel(
      this.panelEl,
      (text) => this.handleUserMessage(text),
      () => this.close(),
    )

    wrapper.appendChild(this.panelEl)
    wrapper.appendChild(this.fabEl)
    document.body.appendChild(wrapper)
  }

  private async restoreOrCreateSession(): Promise<void> {
    const savedId = this.sessionManager?.getSessionId()
    if (savedId) {
      this.sessionId = savedId
      return
    }
    await this.createNewSession()
  }

  private async createNewSession(): Promise<void> {
    if (!this.config || !this.authAPI || !this.sessionManager) return
    try {
      const user = this.config.userProvider?.() || {}
      const result = await this.authAPI.getSessionToken({
        siteId: this.config.siteId,
        token: this.config.token,
        userId: user.userId,
        roles: user.roles,
      })
      this.sessionId = result.sessionId
      this.sessionManager.setSessionId(result.sessionId)
    } catch (err) {
      console.error('[BotSDK] Session creation failed:', err)
    }
  }

  private async handleUserMessage(text: string): Promise<void> {
    if (this.isProcessing || !this.chatAPI || !this.panelInstance) return
    // 用户发新消息时关闭已有的 Tour
    this.tourOverlay?.destroy()
    this.tourOverlay = null
    if (!this.sessionId) {
      await this.createNewSession()
    }
    if (!this.sessionId) {
      this.panelInstance.addMessage({
        id: nanoid(),
        role: 'assistant',
        content: '会话初始化失败，请刷新页面重试',
      })
      return
    }

    this.isProcessing = true
    this.panelInstance.setInputDisabled(true)

    const userMsgId = nanoid()
    this.panelInstance.addMessage({ id: userMsgId, role: 'user', content: text })

    const thinkingId = nanoid()
    this.panelInstance.showThinking(thinkingId)

    const config = this.config!
    const user = config.userProvider?.() || {}
    const pageContext = this.contextStore.get()

    try {
      const { code } = await this.chatAPI.createMessage({
        sessionId: this.sessionId,
        siteId: config.siteId,
        userId: user.userId,
        message: text,
        pageContext,
      })

      const replyUrl = this.chatAPI.getReplyUrl(code)
      this.currentMsgId = nanoid()
      let msgStarted = false

      this.sseClient = new SSEClient(
        replyUrl,
        (data: any) => {
          if (!data || data.type === 'HEARTBEAT') return
          if (data.type !== 'TEXT') console.log('[BotSDK] SSE event:', data.type, data)

          if (data.type === 'THINKING') {
            return
          }

          if (data.type === 'TEXT') {
            if (!msgStarted) {
              msgStarted = true
              this.panelInstance!.hideThinking(thinkingId)
              this.panelInstance!.addMessage({
                id: this.currentMsgId!,
                role: 'assistant',
                content: '',
                streaming: true,
              })
            }
            this.panelInstance!.appendToMessage(this.currentMsgId!, data.text)
            return
          }

          if (data.type === 'CONFIRM_ACTION') {
            this.panelInstance!.hideThinking(thinkingId)
            const confirmId = nanoid()
            this.panelInstance!.addConfirmCard({
              id: confirmId,
              actionId: data.actionId,
              params: data.params,
              summary: data.summary,
              riskLevel: data.riskLevel,
              pageId: data.pageId,
              onConfirm: () => this.executeAction(data.actionId, data.params),
              onCancel: () => {
                this.panelInstance!.addMessage({
                  id: nanoid(),
                  role: 'assistant',
                  content: '好的，已取消操作。',
                })
              },
            })
            return
          }

          if (data.type === 'TOUR_GUIDE') {
            console.log('[BotSDK] TOUR_GUIDE received:', data.flowTitle, data.steps?.length, 'steps')
            this.panelInstance!.hideThinking(thinkingId)
            // 销毁旧的 tour（如果存在）
            this.tourOverlay?.destroy()
            this.tourOverlay = new TourOverlay()
            console.log('[BotSDK] TourOverlay created, starting...')
            this.tourOverlay.start(data.steps, {
              onComplete: () => {
                this.panelInstance?.addMessage({
                  id: nanoid(),
                  role: 'assistant',
                  content: '引导已完成，还有什么可以帮您的吗？',
                })
                this.tourOverlay = null
              },
              onSkip: () => {
                this.panelInstance?.addMessage({
                  id: nanoid(),
                  role: 'assistant',
                  content: '已退出引导。',
                })
                this.tourOverlay = null
              },
            })
            return
          }

          if (data.type === 'COMPLETED') {
            this.panelInstance!.hideThinking(thinkingId)
            if (this.currentMsgId) this.panelInstance!.finalizeMessage(this.currentMsgId)
            this.cleanup()
            return
          }

          if (data.type === 'ERROR') {
            this.panelInstance!.hideThinking(thinkingId)
            this.panelInstance!.addMessage({
              id: nanoid(),
              role: 'assistant',
              content: `抱歉，出现了错误：${data.message}`,
            })
            this.cleanup()
          }
        },
        () => {
          this.panelInstance!.hideThinking(thinkingId)
          this.cleanup()
        },
      )
      this.sseClient.connect()
    } catch (err) {
      this.panelInstance.hideThinking(thinkingId)
      this.panelInstance.addMessage({
        id: nanoid(),
        role: 'assistant',
        content: '网络异常，请稍后重试',
      })
      this.cleanup()
    }
  }

  private async executeAction(actionId: string, params: Record<string, unknown>): Promise<void> {
    try {
      const result = await this.actionRegistry.execute(actionId, params)
      const msgContent = result.success
        ? `操作成功！${result.message || ''}`
        : `操作失败：${result.message || '未知错误'}`
      this.panelInstance?.addMessage({ id: nanoid(), role: 'assistant', content: msgContent })
    } catch (err) {
      this.panelInstance?.addMessage({
        id: nanoid(),
        role: 'assistant',
        content: `操作执行异常：${String(err)}`,
      })
    }
  }

  private cleanup(): void {
    this.isProcessing = false
    this.panelInstance?.setInputDisabled(false)
    this.sseClient?.close()
    this.sseClient = null
    // 注意：不在此销毁 tourOverlay，Tour 有自己的生命周期（完成/跳过）
  }
}

export const BotSDK = new BotSDKInstance()
