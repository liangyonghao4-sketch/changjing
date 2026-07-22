import {
  ROLEPLAY_ANALYSIS_SYSTEM_PROMPT,
  createRoleplayAnalysisSchema,
  createRoleplayModelInput,
  parseRoleplayAnalysisContext,
} from '../prompts/roleplayAnalysisPrompt.js'
import {
  ModelServiceError,
  normalizeModelOutput,
  providerErrorCode,
} from './modelServiceShared.js'
import { createOpenAiCompatibleClient } from './modelClientFactory.js'

export const DEFAULT_DEEPSEEK_BASE_URL = 'https://api.deepseek.com'
export const DEFAULT_DEEPSEEK_MODEL = 'deepseek-v4-flash'

function createDefaultClient() {
  // OPENAI_API_KEY is accepted temporarily so an existing local DeepSeek key
  // can migrate without being copied. New environments should use DEEPSEEK_API_KEY.
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new ModelServiceError('DEEPSEEK_API_KEY is not configured', 'AI_BACKEND_NOT_CONFIGURED')
  }

  return createOpenAiCompatibleClient({
    apiKey,
    baseURL: process.env.DEEPSEEK_BASE_URL || DEFAULT_DEEPSEEK_BASE_URL,
  })
}

export function createDeepSeekAnalysisRequest(request, model = DEFAULT_DEEPSEEK_MODEL) {
  const analysisContext = parseRoleplayAnalysisContext(request.context, request.active_tasks)
  const schema = createRoleplayAnalysisSchema(analysisContext)
  const jsonInstructions = `Return one valid JSON object only. It must match this schema:\n${JSON.stringify(schema)}`

  return {
    analysisContext,
    params: {
      model,
      messages: [
        {
          role: 'system',
          content: `${ROLEPLAY_ANALYSIS_SYSTEM_PROMPT}\n\n${jsonInstructions}`,
        },
        {
          role: 'user',
          content: createRoleplayModelInput(request, analysisContext),
        },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 500,
      temperature: 0,
      stream: false,
      thinking: { type: 'disabled' },
    },
  }
}

export async function analyzeWithDeepSeek(
  request,
  {
    client,
    model = process.env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL,
  } = {},
) {
  const resolvedClient = client || createDefaultClient()
  const { analysisContext, params } = createDeepSeekAnalysisRequest(request, model)

  try {
    const response = await resolvedClient.chat.completions.create(params)
    const content = response.choices?.[0]?.message?.content
    if (!content) {
      throw new ModelServiceError('Model returned no JSON output', 'EMPTY_MODEL_OUTPUT')
    }

    let parsed
    try {
      parsed = JSON.parse(content)
    } catch (error) {
      throw new ModelServiceError('Model output was not valid JSON', 'INVALID_MODEL_OUTPUT', error)
    }

    return normalizeModelOutput(parsed, analysisContext)
  } catch (error) {
    if (error instanceof ModelServiceError) throw error
    throw new ModelServiceError(
      'DeepSeek request failed',
      providerErrorCode(error, 'deepseek'),
      error,
    )
  }
}
