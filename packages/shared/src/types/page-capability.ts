export type TRiskLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5'

export interface IActionParam {
  key: string
  label: string
  type: 'string' | 'number' | 'boolean' | 'enum' | 'file' | 'staff' | 'array'
  required?: boolean
  description?: string
  options?: string[]
}

export interface IPageAction {
  actionId: string
  label: string
  description: string
  riskLevel: TRiskLevel
  params: IActionParam[]
  confirmTemplate: string | null
  successNext?: string
  notes?: string[]
}

export interface IPageSection {
  sectionId: string
  title: string
  goal: string
  actions?: IPageAction[]
  [key: string]: unknown
}

export interface IPageCapability {
  siteId: string
  pageId: string
  title: string
  route?: string
  goal: string
  businessFlow?: string
  roles?: string[]
  sections?: IPageSection[]
  actions?: IPageAction[]
  requiredFields?: IActionParam[]
  commonErrors?: Array<string | { error: string; cause?: string; solution?: string }>
  faq?: string[]
  status?: 'draft' | 'approved' | 'deprecated'
}

export interface IBusinessFlowStep {
  step: number
  pageId: string
  action?: string
  title: string
  detail: string
  nextCondition?: string
  condition?: string
  alternative?: string
  section?: string
}

export interface IBusinessFlow {
  flowId: string
  title: string
  description: string
  roles: string[]
  steps: IBusinessFlowStep[]
}

export interface IBusinessFlows {
  siteId: string
  flows: IBusinessFlow[]
}
