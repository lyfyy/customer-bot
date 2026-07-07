import OpenAI from 'openai'
import { Retriever } from '../../rag/retriever'

export const searchKnowledgeBaseTool: OpenAI.Chat.ChatCompletionTool = {
  type: 'function',
  function: {
    name: 'search_knowledge_base',
    description: '从知识库检索帮助文档、FAQ、操作手册相关内容。当需要详细说明或用户问题需要知识库支持时调用。',
    parameters: {
      type: 'object',
      properties: {
        siteId: { type: 'string', description: '站点ID' },
        query: { type: 'string', description: '检索查询词' },
        topK: { type: 'number', description: '返回结果数量，默认3', default: 3 },
      },
      required: ['siteId', 'query'],
    },
  },
}

export async function executeSearchKnowledgeBase(
  params: { siteId: string; query: string; topK?: number },
  retriever: Retriever,
): Promise<string> {
  const results = await retriever.search(params.siteId, params.query, params.topK || 3)
  if (!results.length) {
    return JSON.stringify({ results: [], message: '知识库中未找到相关内容' })
  }
  return JSON.stringify({
    results: results.map((r) => ({ title: r.title, content: r.content, relevance: r.score.toFixed(3) })),
  })
}
