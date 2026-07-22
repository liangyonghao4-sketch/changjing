import { analyzeWithDeepSeek } from './deepseekAnalysisService.js'
import { ModelServiceError } from './modelServiceShared.js'
import { analyzeWithOpenAI } from './openaiAnalysisService.js'

export const DEFAULT_AI_PROVIDER = 'openai'

export function getConfiguredAiProvider() {
  return (process.env.AI_PROVIDER || DEFAULT_AI_PROVIDER).trim().toLowerCase()
}

export async function analyzeWithConfiguredProvider(request, options = {}) {
  const provider = options.provider || getConfiguredAiProvider()

  if (provider === 'deepseek') {
    return analyzeWithDeepSeek(request, options.deepseek)
  }

  if (provider === 'openai') {
    return analyzeWithOpenAI(request, options.openai)
  }

  throw new ModelServiceError(`Unsupported AI provider: ${provider}`, 'UNSUPPORTED_AI_PROVIDER')
}

export { ModelServiceError }
