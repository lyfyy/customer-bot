export enum EBotSSEType {
  THINKING = 'THINKING',
  TEXT = 'TEXT',
  CONFIRM_ACTION = 'CONFIRM_ACTION',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  HEARTBEAT = 'HEARTBEAT',
}

export type TBotSSEEvent =
  | { type: EBotSSEType.THINKING; text: string }
  | { type: EBotSSEType.TEXT; text: string }
  | {
      type: EBotSSEType.CONFIRM_ACTION
      actionId: string
      params: Record<string, unknown>
      summary: string
      riskLevel: string
      pageId: string
    }
  | { type: EBotSSEType.COMPLETED }
  | { type: EBotSSEType.ERROR; message: string }
  | { type: EBotSSEType.HEARTBEAT }
