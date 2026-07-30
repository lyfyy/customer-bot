export enum EBotSSEType {
  THINKING = 'THINKING',
  TEXT = 'TEXT',
  CONFIRM_ACTION = 'CONFIRM_ACTION',
  TOUR_GUIDE = 'TOUR_GUIDE',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  HEARTBEAT = 'HEARTBEAT',
}

export interface ITourStep {
  /** CSS 选择器，用于定位目标元素，如 [data-action="createTrainee"] */
  selector: string
  /** 提示卡相对于目标元素的展示位置 */
  placement: 'top' | 'bottom' | 'left' | 'right'
  /** 步骤标题 */
  title: string
  /** 步骤详细描述 */
  description: string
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
  | {
      type: EBotSSEType.TOUR_GUIDE
      flowId: string
      flowTitle: string
      steps: ITourStep[]
    }
  | { type: EBotSSEType.COMPLETED }
  | { type: EBotSSEType.ERROR; message: string }
  | { type: EBotSSEType.HEARTBEAT }
