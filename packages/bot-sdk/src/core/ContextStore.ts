export interface IPageContext {
  pageId: string
  pageTitle?: string
  formState?: Record<string, unknown>
  validationErrors?: Record<string, string>
  availableActions?: string[]
  disabledActions?: Record<string, string>
  customData?: Record<string, unknown>
}

export class ContextStore {
  private context: IPageContext = { pageId: '' }
  private listeners: Array<(ctx: IPageContext) => void> = []

  update(ctx: Partial<IPageContext>): void {
    this.context = { ...this.context, ...ctx }
    this.listeners.forEach((fn) => fn(this.context))
  }

  get(): IPageContext {
    return { ...this.context }
  }

  onChange(fn: (ctx: IPageContext) => void): () => void {
    this.listeners.push(fn)
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn)
    }
  }
}
