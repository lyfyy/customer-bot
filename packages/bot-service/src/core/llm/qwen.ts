import OpenAI from 'openai'

export enum ERole {
  SYSTEM = 'system',
  USER = 'user',
  ASSISTANT = 'assistant',
  TOOL = 'tool',
}

export interface IPrompt {
  role: ERole
  text: string
  tool_call_id?: string
  tool_calls?: unknown[]
  name?: string
}

export interface ILLMResult {
  functions: Array<{ name: string; arguments: string; toolCallId: string }>
  sessionId: string
  text: string
  usage: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  message: Record<string, unknown>
}

export interface ILLMChatOption {
  modelName: string
  prompts: IPrompt[]
  tools?: OpenAI.Chat.ChatCompletionTool[]
  completionParams?: Record<string, unknown>
  onInit?: (result: ILLMResult) => void
  onProgress?: (result: ILLMResult) => void
  onComplete?: (result: ILLMResult) => void
}

export class QWEN {
  host: string
  apiKey: string

  constructor({ apiKey, host }: { apiKey: string; host?: string }) {
    this.apiKey = apiKey
    this.host = host || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
  }

  async chatCompletion({
    modelName,
    prompts,
    tools,
    completionParams = {},
    onInit,
    onProgress,
    onComplete,
  }: ILLMChatOption): Promise<ILLMResult> {
    const openai = new OpenAI({ baseURL: this.host, apiKey: this.apiKey })

    const result: ILLMResult = {
      functions: [],
      sessionId: '',
      text: '',
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      message: {},
    }

    return new Promise(async (resolve) => {
      const chatParams: any = {
        model: modelName,
        messages: prompts.map((item) => {
          const msg: any = { role: item.role, content: item.text }
          if (item.tool_call_id) msg.tool_call_id = item.tool_call_id
          if (item.tool_calls) msg.tool_calls = item.tool_calls
          if (item.name) msg.name = item.name
          if (item.text === null) msg.content = null
          return msg
        }),
        stream: true,
        stream_options: { include_usage: true },
        temperature: 0.7,
        ...completionParams,
      }
      if (tools?.length) Object.assign(chatParams, { tools })

      const completion = await openai.chat.completions.create(chatParams)
      for await (const chunk of completion as any) {
        if (!result.sessionId) {
          result.sessionId = chunk.id
          onInit?.(JSON.parse(JSON.stringify(result)))
        }

        const delta = chunk?.choices?.[0]?.delta
        if (delta?.content) {
          result.text += delta.content || ''
          onProgress?.(JSON.parse(JSON.stringify(result)))
        } else if (delta?.tool_calls?.[0]?.function) {
          const { name, arguments: args, id } = delta.tool_calls[0].function
          if (name) {
            result.functions.push({ name, arguments: args || '', toolCallId: id || '' })
          } else {
            result.functions[result.functions.length - 1].arguments += args || ''
          }
        }

        if (result.functions.length) {
          const { name, arguments: args, toolCallId } = result.functions[0]
          Object.assign(result.message, {
            role: ERole.ASSISTANT,
            text: null,
            tool_calls: [
              {
                index: 0,
                id: toolCallId,
                type: 'function',
                function: { name, arguments: args },
              },
            ],
          })
        }

        if (chunk?.usage?.total_tokens) {
          const { prompt_tokens, completion_tokens, total_tokens } = chunk.usage
          result.usage = {
            promptTokens: prompt_tokens,
            completionTokens: completion_tokens,
            totalTokens: total_tokens,
          }
          onComplete?.(JSON.parse(JSON.stringify(result)))
          resolve(JSON.parse(JSON.stringify(result)))
        }
      }
    })
  }

  async embedText(text: string, embeddingModel = 'text-embedding-v3'): Promise<number[]> {
    const openai = new OpenAI({ baseURL: this.host, apiKey: this.apiKey })
    const response = await openai.embeddings.create({
      model: embeddingModel,
      input: text,
    })
    return response.data[0].embedding
  }
}
