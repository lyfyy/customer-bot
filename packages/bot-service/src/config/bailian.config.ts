/**
 * 百炼 / DashScope 配置
 *
 * 读取优先级（与 AI-Studio-Chat 对齐，并兼容常见命名）：
 * - API Key: ALIYUN_BAILIAN_APIKEY > CHAT_API_KEY > DASHSCOPE_API_KEY
 * - Host:    ALIYUN_BAILIAN_HOST（默认 https://dashscope.aliyuncs.com/compatible-mode/v1）
 *
 * AI-Studio-Chat 实际用法：
 * - config.yaml: AiStrategy.chatApiKey ← ${CHAT_API_KEY}
 * - qwen.ts: host 写死为 compatible-mode/v1，new QWEN({ apiKey })
 */
export interface IBailianConfig {
  host: string
  apiKey: string
  chatModel: string
  embeddingModel: string
}

const DEFAULT_HOST = 'https://dashscope.aliyuncs.com/compatible-mode/v1'

export function getBailianConfig(): IBailianConfig {
  const apiKey =
    process.env.ALIYUN_BAILIAN_APIKEY ||
    process.env.ALIYUN_BAILIAN_API_KEY ||
    process.env.CHAT_API_KEY ||
    process.env.DASHSCOPE_API_KEY ||
    ''

  return {
    host: process.env.ALIYUN_BAILIAN_HOST || DEFAULT_HOST,
    apiKey,
    chatModel: process.env.QWEN_MODEL_NAME || 'qwen-plus-latest',
    embeddingModel: process.env.QWEN_EMBEDDING_MODEL || 'text-embedding-v3',
  }
}

export function createQwenOptions() {
  const { host, apiKey } = getBailianConfig()
  return { host, apiKey }
}
