export interface IMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  streaming?: boolean
}

export interface IConfirmAction {
  id: string
  actionId: string
  params: Record<string, unknown>
  summary: string
  riskLevel: string
  pageId: string
  onConfirm: () => void
  onCancel: () => void
}

type MessageOrAction = { type: 'message'; data: IMessage } | { type: 'confirm'; data: IConfirmAction }

// ── 轻量 Markdown 渲染器 ──────────────────────────────────────────────────────
function escHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function renderMarkdown(raw: string): string {
  // 先提取代码块，避免后续正则误匹配
  const codeBlocks: string[] = []
  let s = raw.replace(/```[\w]*\r?\n?([\s\S]*?)```/gm, (_m, code: string) => {
    codeBlocks.push(`<pre><code>${escHtml(code.trim())}</code></pre>`)
    return `\x00CB${codeBlocks.length - 1}\x00`
  })
  const inlines: string[] = []
  s = s.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    inlines.push(`<code>${escHtml(code)}</code>`)
    return `\x00IC${inlines.length - 1}\x00`
  })

  s = escHtml(s)

  // 标题
  s = s.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  s = s.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  s = s.replace(/^# (.+)$/gm, '<h1>$1</h1>')
  // 粗体 + 斜体
  s = s.replace(/\*\*\*([^*\n]+)\*\*\*/g, '<strong><em>$1</em></strong>')
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>')
  // 无序列表（- 或 •）
  s = s.replace(/^[•\-*]\s+(.+)$/gm, '<li>$1</li>')
  // 有序列表
  s = s.replace(/^\d+[.、)]\s+(.+)$/gm, '<li>$1</li>')
  // 连续 li 包裹成 ul
  s = s.replace(/(<li>[\s\S]*?<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
  // 链接
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  // 段落 & 换行
  s = s.replace(/\n{2,}/g, '</p><p>')
  s = s.replace(/\n/g, '<br>')
  s = `<p>${s}</p>`.replace(/<p><\/p>/g, '')

  // 还原代码块
  codeBlocks.forEach((c, i) => { s = s.replace(`\x00CB${i}\x00`, c) })
  inlines.forEach((c, i) => { s = s.replace(`\x00IC${i}\x00`, c) })
  return s
}
// ─────────────────────────────────────────────────────────────────────────────

export class ChatPanel {
  private container: HTMLElement
  private messagesEl!: HTMLElement
  private inputEl!: HTMLTextAreaElement
  private sendBtn!: HTMLButtonElement
  private expandBtn!: HTMLButtonElement
  private onSend: (text: string) => void
  private onClose: () => void
  private items: MessageOrAction[] = []

  // 展开状态
  private isExpanded = false

  // 拖拽状态
  private isDragging = false
  private dragStartX = 0
  private dragStartY = 0
  private panelStartLeft = 0
  private panelStartTop = 0

  constructor(
    container: HTMLElement,
    onSend: (text: string) => void,
    onClose: () => void,
  ) {
    this.container = container
    this.onSend = onSend
    this.onClose = onClose
    this.render()
  }

  private render() {
    this.container.innerHTML = `
      <div class="bot-sdk-header" id="bot-drag-handle">
        <div class="bot-sdk-header-title">
          <span>🤖</span>
          <span>智能客服</span>
        </div>
        <div class="bot-sdk-header-actions">
          <button class="bot-sdk-icon-btn" id="bot-expand-btn" title="展开/收起">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M9.5 1.5H14.5V6.5M6.5 14.5H1.5V9.5M14.5 1.5L9 7M7 9L1.5 14.5"/>
            </svg>
          </button>
          <button class="bot-sdk-icon-btn" id="bot-close-btn" title="关闭">✕</button>
        </div>
      </div>
      <div class="bot-sdk-messages" id="bot-messages"></div>
      <div class="bot-sdk-input-area">
        <textarea
          class="bot-sdk-input"
          id="bot-input"
          placeholder="请输入您的问题… (Enter 发送，Shift+Enter 换行)"
          rows="1"
        ></textarea>
        <button class="bot-sdk-send-btn" id="bot-send-btn" title="发送">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path d="M2 10L18 3l-4 7 4 7L2 10z"/>
          </svg>
        </button>
      </div>
    `

    this.messagesEl = this.container.querySelector('#bot-messages')!
    this.inputEl   = this.container.querySelector('#bot-input')!
    this.sendBtn   = this.container.querySelector('#bot-send-btn')!
    this.expandBtn = this.container.querySelector('#bot-expand-btn')!

    this.container.querySelector('#bot-close-btn')!.addEventListener('click', () => this.onClose())
    this.expandBtn.addEventListener('click', () => this.toggleExpand())

    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        this.handleSend()
      }
    })
    this.inputEl.addEventListener('input', () => {
      this.inputEl.style.height = 'auto'
      this.inputEl.style.height = Math.min(this.inputEl.scrollHeight, 100) + 'px'
    })
    this.sendBtn.addEventListener('click', () => this.handleSend())

    // 拖拽（仅在默认尺寸模式）
    const handle = this.container.querySelector('#bot-drag-handle') as HTMLElement
    handle.addEventListener('mousedown', (e) => this.onDragStart(e))

    this.addWelcomeMessage()
  }

  // ── 展开 / 收起 ──────────────────────────────────────────────────────────────
  private toggleExpand() {
    this.isExpanded = !this.isExpanded
    if (this.isExpanded) {
      this.container.classList.add('expanded')
      // 展开时清除拖拽留下的定位，让 CSS 接管
      this.container.style.left  = ''
      this.container.style.top   = ''
      this.container.style.right = ''
      this.container.style.bottom = ''
      this.expandBtn.innerHTML = `
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M13 3L8.5 7.5M3 13L7.5 8.5M8.5 3H13V7.5M7.5 13H3V8.5"/>
        </svg>`
      this.expandBtn.title = '收起'
    } else {
      this.container.classList.remove('expanded')
      this.expandBtn.innerHTML = `
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M9.5 1.5H14.5V6.5M6.5 14.5H1.5V9.5M14.5 1.5L9 7M7 9L1.5 14.5"/>
        </svg>`
      this.expandBtn.title = '展开'
    }
    this.scrollToBottom()
  }

  // ── 拖拽 ─────────────────────────────────────────────────────────────────────
  private onDragStart = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    if (this.isExpanded) return

    e.preventDefault()
    const rect = this.container.getBoundingClientRect()
    this.isDragging   = true
    this.dragStartX   = e.clientX
    this.dragStartY   = e.clientY
    this.panelStartLeft = rect.left
    this.panelStartTop  = rect.top

    // 切到绝对定位
    this.container.style.bottom = 'auto'
    this.container.style.right  = 'auto'
    this.container.style.left   = rect.left + 'px'
    this.container.style.top    = rect.top  + 'px'
    this.container.style.cursor = 'grabbing'
    document.body.style.userSelect = 'none'

    document.addEventListener('mousemove', this.onDragMove)
    document.addEventListener('mouseup',   this.onDragEnd)
  }

  private onDragMove = (e: MouseEvent) => {
    if (!this.isDragging) return
    const dx = e.clientX - this.dragStartX
    const dy = e.clientY - this.dragStartY
    const maxX = window.innerWidth  - this.container.offsetWidth
    const maxY = window.innerHeight - this.container.offsetHeight
    this.container.style.left = Math.max(0, Math.min(maxX, this.panelStartLeft + dx)) + 'px'
    this.container.style.top  = Math.max(0, Math.min(maxY, this.panelStartTop  + dy)) + 'px'
  }

  private onDragEnd = () => {
    this.isDragging = false
    this.container.style.cursor = ''
    document.body.style.userSelect = ''
    document.removeEventListener('mousemove', this.onDragMove)
    document.removeEventListener('mouseup',   this.onDragEnd)
  }

  // ── 消息 ─────────────────────────────────────────────────────────────────────
  private addWelcomeMessage() {
    this.addMessage({
      id: 'welcome',
      role: 'assistant',
      content: '你好！我是智能客服助手，有什么可以帮您的吗？',
    })
  }

  private handleSend() {
    const text = this.inputEl.value.trim()
    if (!text) return
    this.inputEl.value = ''
    this.inputEl.style.height = 'auto'
    this.onSend(text)
  }

  addMessage(msg: IMessage): HTMLElement {
    const existing = this.messagesEl.querySelector(`[data-id="${msg.id}"]`)
    if (existing) {
      const bubble = existing.querySelector('.bot-sdk-bubble') as HTMLElement
      if (bubble && !msg.streaming) {
        bubble.innerHTML = renderMarkdown(msg.content)
        bubble.classList.remove('streaming')
      }
      return existing as HTMLElement
    }

    this.items.push({ type: 'message', data: msg })

    const el = document.createElement('div')
    el.className = `bot-sdk-message ${msg.role}`
    el.dataset.id = msg.id

    const avatar = document.createElement('div')
    avatar.className = 'bot-sdk-avatar'
    avatar.textContent = msg.role === 'assistant' ? '🤖' : '👤'

    const bubble = document.createElement('div')
    bubble.className = `bot-sdk-bubble${msg.streaming ? ' streaming' : ''}`

    if (msg.streaming) {
      // 流式阶段：只存储原始文本，不暴露给用户（避免原始字符逐字跳动）
      bubble.dataset.raw = ''
      bubble.innerHTML = `
        <div class="bot-generating">
          <span>生成中</span>
          <div class="bot-sdk-dots"><span></span><span></span><span></span></div>
        </div>`
    } else {
      bubble.innerHTML = renderMarkdown(msg.content)
    }

    el.appendChild(avatar)
    el.appendChild(bubble)
    this.messagesEl.appendChild(el)
    this.scrollToBottom()
    return el
  }

  appendToMessage(id: string, text: string): void {
    const el = this.messagesEl.querySelector(`[data-id="${id}"]`)
    if (!el) return
    const bubble = el.querySelector('.bot-sdk-bubble') as HTMLElement
    if (bubble) {
      // 只累积原始文本，不更新 DOM（防止半截 Markdown + 避免用户看到逐字生成）
      bubble.dataset.raw = (bubble.dataset.raw || '') + text
    }
  }

  finalizeMessage(id: string): void {
    const el = this.messagesEl.querySelector(`[data-id="${id}"]`)
    if (!el) return
    const bubble = el.querySelector('.bot-sdk-bubble') as HTMLElement
    if (bubble) {
      const raw = bubble.dataset.raw || ''
      // 生成完成：一次性以 Markdown 格式呈现
      bubble.innerHTML = renderMarkdown(raw)
      bubble.classList.remove('streaming')
      delete bubble.dataset.raw
    }
    this.scrollToBottom()
  }

  showThinking(id: string): void {
    if (this.messagesEl.querySelector(`[data-thinking="${id}"]`)) return
    const el = document.createElement('div')
    el.className = 'bot-sdk-message assistant'
    el.dataset.thinking = id
    el.innerHTML = `
      <div class="bot-sdk-avatar">🤖</div>
      <div class="bot-sdk-thinking">
        <span>思考中</span>
        <div class="bot-sdk-dots"><span></span><span></span><span></span></div>
      </div>`
    this.messagesEl.appendChild(el)
    this.scrollToBottom()
  }

  hideThinking(id: string): void {
    this.messagesEl.querySelector(`[data-thinking="${id}"]`)?.remove()
  }

  addConfirmCard(confirm: IConfirmAction): void {
    this.items.push({ type: 'confirm', data: confirm })

    const el = document.createElement('div')
    el.className = 'bot-sdk-message assistant'
    el.dataset.id = `confirm-${confirm.id}`

    const avatar = document.createElement('div')
    avatar.className = 'bot-sdk-avatar'
    avatar.textContent = '🤖'

    const card = document.createElement('div')
    card.className = 'bot-sdk-confirm-card'
    card.innerHTML = `
      <div class="title">⚡ 操作确认</div>
      <div class="summary">${escHtml(confirm.summary)}</div>
      <div class="risk ${confirm.riskLevel}">风险等级：${confirm.riskLevel}</div>
      <div class="actions">
        <button class="btn-cancel">取消</button>
        <button class="btn-confirm">确认执行</button>
      </div>`

    card.querySelector('.btn-confirm')!.addEventListener('click', () => {
      confirm.onConfirm()
      card.querySelector('.actions')!.innerHTML = '<span style="color:#4D47DC;font-size:12px">✓ 已确认，正在执行…</span>'
    })
    card.querySelector('.btn-cancel')!.addEventListener('click', () => {
      confirm.onCancel()
      card.querySelector('.actions')!.innerHTML = '<span style="color:#999;font-size:12px">已取消</span>'
    })

    el.appendChild(avatar)
    el.appendChild(card)
    this.messagesEl.appendChild(el)
    this.scrollToBottom()
  }

  setInputDisabled(disabled: boolean): void {
    this.inputEl.disabled = disabled
    this.sendBtn.disabled = disabled
  }

  private scrollToBottom(): void {
    setTimeout(() => { this.messagesEl.scrollTop = this.messagesEl.scrollHeight }, 10)
  }

  clear(): void {
    this.messagesEl.innerHTML = ''
    this.items = []
    this.addWelcomeMessage()
  }
}
