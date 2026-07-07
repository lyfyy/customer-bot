export type ActionHandler = (params: Record<string, unknown>) => Promise<{ success: boolean; message?: string }>

export class ActionRegistry {
  private handlers: Map<string, ActionHandler> = new Map()

  register(actionId: string, handler: ActionHandler): void {
    this.handlers.set(actionId, handler)
  }

  async execute(actionId: string, params: Record<string, unknown>): Promise<{ success: boolean; message?: string }> {
    const handler = this.handlers.get(actionId)
    if (!handler) {
      return { success: false, message: `Action "${actionId}" is not registered` }
    }
    return handler(params)
  }

  has(actionId: string): boolean {
    return this.handlers.has(actionId)
  }
}
