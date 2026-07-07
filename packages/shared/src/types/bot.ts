export interface IBotPageContext {
  pageId: string
  pageTitle?: string
  formState?: Record<string, unknown>
  validationErrors?: Record<string, string>
  availableActions?: string[]
  disabledActions?: Record<string, string>
  customData?: Record<string, unknown>
}

export interface IBotChatRequest {
  sessionId?: string
  siteId: string
  userId?: string
  message: string
  pageContext?: IBotPageContext
}

export interface IBotSession {
  sessionId: string
  siteId: string
  userId?: string
  roles?: string[]
  createdAt: Date
  lastActiveAt: Date
}

export interface IBotMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  pageContext?: IBotPageContext
  createdAt?: Date
}

export enum EBotIntentType {
  OPERATION_GUIDE = 'operation_guide',
  STATE_DIAGNOSIS = 'state_diagnosis',
  FIELD_EXPLAIN = 'field_explain',
  FLOW_EXPLAIN = 'flow_explain',
  AGENT_ACTION = 'agent_action',
  ERROR_HANDLE = 'error_handle',
  TRANSFER_HUMAN = 'transfer_human',
  GENERAL_QA = 'general_qa',
}
