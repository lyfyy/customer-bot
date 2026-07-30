import type { ITourStep } from '@bot/shared'

export interface ITourCallbacks {
  onComplete?: () => void
  onSkip?: () => void
  onStepChange?: (current: number, total: number) => void
}

/**
 * Tour 引导覆盖层组件
 *
 * 在页面上逐步骤高亮目标元素，显示引导提示卡。
 * 使用 box-shadow "镂空" 技术实现 spotlight 效果。
 */
export class TourOverlay {
  private steps: ITourStep[] = []
  private currentIndex = 0
  private callbacks: ITourCallbacks = {}
  private overlayEl: HTMLElement | null = null
  private tooltipEl: HTMLElement | null = null
  private spotlightEl: HTMLElement | null = null
  private destroyed = false

  // 用于 resize/scroll 去抖
  private resizeTimer = 0
  private onResize: () => void
  private onScroll: () => void

  constructor() {
    this.onResize = () => {
      clearTimeout(this.resizeTimer)
      this.resizeTimer = window.setTimeout(() => this.positionSpotlight(), 80)
    }
    this.onScroll = () => this.positionSpotlight()
  }

  // ── 公共 API ──────────────────────────────────────────────────────────────────

  /** 启动引导 */
  start(steps: ITourStep[], callbacks?: ITourCallbacks): void {
    if (this.destroyed) return
    this.cleanup()

    this.steps = steps.filter((s) => s.selector && s.title)
    if (this.steps.length === 0) return

    this.currentIndex = 0
    this.callbacks = callbacks || {}

    this.render()
    this.showStep(0)
    this.bindGlobalEvents()
  }

  /** 跳到下一步 */
  next(): void {
    if (this.currentIndex < this.steps.length - 1) {
      this.showStep(this.currentIndex + 1)
    } else {
      this.complete()
    }
  }

  /** 跳到上一步 */
  prev(): void {
    if (this.currentIndex > 0) {
      this.showStep(this.currentIndex - 1)
    }
  }

  /** 跳过整个引导 */
  skip(): void {
    this.callbacks.onSkip?.()
    this.destroy()
  }

  /** 完成引导 */
  complete(): void {
    this.callbacks.onComplete?.()
    this.destroy()
  }

  /** 销毁覆盖层，移除所有 DOM 和事件 */
  destroy(): void {
    this.destroyed = true
    this.cleanup()
    this.steps = []
    this.callbacks = {}
  }

  // ── 渲染 ──────────────────────────────────────────────────────────────────────

  private render(): void {
    // 遮罩层
    this.overlayEl = document.createElement('div')
    this.overlayEl.className = 'bot-sdk-tour-overlay'

    // 高亮孔（用独立 div 覆盖 overlay 上方来模拟镂空）
    this.spotlightEl = document.createElement('div')
    this.spotlightEl.className = 'bot-sdk-tour-spotlight'

    // 提示卡
    this.tooltipEl = document.createElement('div')
    this.tooltipEl.className = 'bot-sdk-tour-tooltip'
    this.tooltipEl.setAttribute('role', 'dialog')
    this.tooltipEl.setAttribute('aria-live', 'polite')

    document.body.appendChild(this.overlayEl)
    document.body.appendChild(this.spotlightEl)
    document.body.appendChild(this.tooltipEl)
  }

  // ── 步骤切换 ──────────────────────────────────────────────────────────────────

  private showStep(index: number): void {
    this.currentIndex = index
    const step = this.steps[index]
    if (!step) return

    this.renderTooltipContent(step)
    this.positionSpotlight()

    this.callbacks.onStepChange?.(index + 1, this.steps.length)
  }

  private renderTooltipContent(step: ITourStep): void {
    if (!this.tooltipEl) return

    const total = this.steps.length
    const current = this.currentIndex + 1
    const isFirst = this.currentIndex === 0
    const isLast = this.currentIndex === total - 1

    this.tooltipEl.innerHTML = `
      <div class="bot-sdk-tour-tooltip-inner">
        <div class="bot-sdk-tour-step-badge">${current} / ${total}</div>
        <h3 class="bot-sdk-tour-step-title">${escHtml(step.title)}</h3>
        <p class="bot-sdk-tour-step-desc">${escHtml(step.description)}</p>
        <div class="bot-sdk-tour-nav">
          <button class="bot-sdk-tour-btn btn-prev" ${isFirst ? 'disabled' : ''}>
            ← 上一步
          </button>
          <button class="bot-sdk-tour-btn btn-skip">跳过</button>
          <button class="bot-sdk-tour-btn btn-next">
            ${isLast ? '✓ 完成' : '下一步 →'}
          </button>
        </div>
      </div>
    `

    // 绑定按钮事件
    this.tooltipEl.querySelector('.btn-prev')?.addEventListener('click', () => this.prev())
    this.tooltipEl.querySelector('.btn-skip')?.addEventListener('click', () => this.skip())
    this.tooltipEl.querySelector('.btn-next')?.addEventListener('click', () => {
      if (isLast) {
        this.complete()
      } else {
        this.next()
      }
    })
  }

  // ── 定位 ──────────────────────────────────────────────────────────────────────

  private positionSpotlight(): void {
    const step = this.steps[this.currentIndex]
    if (!step || !this.overlayEl || !this.spotlightEl || !this.tooltipEl) return

    const target = this.findTarget(step.selector)
    const overlay = this.overlayEl
    const spotlight = this.spotlightEl
    const tooltip = this.tooltipEl

    if (!target) {
      // 降级：居中显示
      overlay.className = 'bot-sdk-tour-overlay'
      spotlight.className = 'bot-sdk-tour-spotlight centered'
      spotlight.style.cssText = ''
      tooltip.className = 'bot-sdk-tour-tooltip centered'
      tooltip.style.cssText = ''
      return
    }

    // 滚动到目标
    target.scrollIntoView({ behavior: 'smooth', block: 'center' })

    const targetRect = target.getBoundingClientRect()
    const padding = 8

    // Spotlight 定位（稍大于目标元素）
    spotlight.className = 'bot-sdk-tour-spotlight'
    spotlight.style.cssText = `
      left: ${targetRect.left - padding}px;
      top: ${targetRect.top - padding}px;
      width: ${targetRect.width + padding * 2}px;
      height: ${targetRect.height + padding * 2}px;
    `

    // 更新 overlay box-shadow（镂空效果）
    const holeX = targetRect.left + targetRect.width / 2
    const holeY = targetRect.top + targetRect.height / 2
    const holeR = Math.max(targetRect.width, targetRect.height) / 2 + padding + 4
    const spread = Math.max(window.innerWidth, window.innerHeight)

    overlay.className = 'bot-sdk-tour-overlay'
    overlay.style.boxShadow = `0 0 0 ${spread}px rgba(0,0,0,.55)`

    // 用 spread box-shadow 其实不够做镂空——修正：切到 clip-path 方案
    // 实际上 box-shadow spread 不能镂空。改用：
    // overlay 全覆盖 + spotlight 用白色/透明背景 + 边框画出高亮框
    // 这里使用更简洁的做法：overlay 是全黑的，spotlight 区域用 outline 高亮
    overlay.style.cssText = ''
    overlay.style.position = 'fixed'
    overlay.style.inset = '0'
    overlay.style.background = 'rgba(0,0,0,.55)'
    overlay.style.zIndex = '99990'

    spotlight.style.cssText = `
      position: fixed;
      left: ${targetRect.left - padding}px;
      top: ${targetRect.top - padding}px;
      width: ${targetRect.width + padding * 2}px;
      height: ${targetRect.height + padding * 2}px;
      background: transparent;
      outline: 9999px solid rgba(0,0,0,.55);
      border-radius: 6px;
      box-shadow: 0 0 0 2px #4D47DC;
      z-index: 99991;
      pointer-events: none;
    `

    // Tooltip 定位
    const placement = step.placement || 'bottom'
    const tooltipRect = tooltip.getBoundingClientRect()
    const { left: tl, top: tt } = this.calcTooltipPosition(
      targetRect,
      tooltipRect.width || 320,
      tooltipRect.height || 160,
      placement,
    )

    tooltip.className = `bot-sdk-tour-tooltip placement-${placement}`
    tooltip.style.cssText = `
      position: fixed;
      left: ${tl}px;
      top: ${tt}px;
      z-index: 99992;
    `
  }

  // ── 工具方法 ──────────────────────────────────────────────────────────────────

  private findTarget(selector: string): HTMLElement | null {
    try {
      return document.querySelector(selector) as HTMLElement | null
    } catch {
      return null
    }
  }

  private calcTooltipPosition(
    target: DOMRect,
    tooltipW: number,
    tooltipH: number,
    placement: 'top' | 'bottom' | 'left' | 'right',
  ): { left: number; top: number } {
    const gap = 16
    const vw = window.innerWidth
    const vh = window.innerHeight

    let left = 0
    let top = 0

    switch (placement) {
      case 'bottom':
        left = Math.max(16, Math.min(vw - tooltipW - 16, target.left + target.width / 2 - tooltipW / 2))
        top = target.bottom + gap
        // 放不下则翻到上面
        if (top + tooltipH > vh - 16) top = target.top - tooltipH - gap
        break
      case 'top':
        left = Math.max(16, Math.min(vw - tooltipW - 16, target.left + target.width / 2 - tooltipW / 2))
        top = target.top - tooltipH - gap
        if (top < 16) top = target.bottom + gap
        break
      case 'right':
        left = target.right + gap
        top = Math.max(16, Math.min(vh - tooltipH - 16, target.top + target.height / 2 - tooltipH / 2))
        if (left + tooltipW > vw - 16) left = target.left - tooltipW - gap
        break
      case 'left':
        left = target.left - tooltipW - gap
        top = Math.max(16, Math.min(vh - tooltipH - 16, target.top + target.height / 2 - tooltipH / 2))
        if (left < 16) left = target.right + gap
        break
    }

    return { left: Math.max(0, left), top: Math.max(0, top) }
  }

  // ── 事件绑定 ──────────────────────────────────────────────────────────────────

  private bindGlobalEvents(): void {
    window.addEventListener('resize', this.onResize)
    window.addEventListener('scroll', this.onScroll, { passive: true })
    document.addEventListener('keydown', this.onKeyDown)
  }

  private unbindGlobalEvents(): void {
    window.removeEventListener('resize', this.onResize)
    window.removeEventListener('scroll', this.onScroll)
    document.removeEventListener('keydown', this.onKeyDown)
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault()
        this.next()
        break
      case 'ArrowLeft':
        e.preventDefault()
        this.prev()
        break
      case 'Escape':
        e.preventDefault()
        this.skip()
        break
    }
  }

  // ── 清理 ──────────────────────────────────────────────────────────────────────

  private cleanup(): void {
    this.unbindGlobalEvents()
    this.overlayEl?.remove()
    this.spotlightEl?.remove()
    this.tooltipEl?.remove()
    this.overlayEl = null
    this.spotlightEl = null
    this.tooltipEl = null
  }
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
