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

export const DEFAULT_OPENAI_MODEL = 'gpt-5.4-mini'

function createDefaultClient() {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new ModelServiceError('OPENAI_API_KEY is not configured', 'AI_BACKEND_NOT_CONFIGURED')
  }

  return createOpenAiCompatibleClient({ apiKey })
}

export function createOpenAiAnalysisRequest(request, model = DEFAULT_OPENAI_MODEL) {
  const analysisContext = parseRoleplayAnalysisContext(request.context, request.active_tasks)

  return {
    analysisContext,
    params: {
      model,
      store: false,
      reasoning: { effort: 'low' },
      instructions: ROLEPLAY_ANALYSIS_SYSTEM_PROMPT,
      input: createRoleplayModelInput(request, analysisContext),
      max_output_tokens: 500,
      text: {
        format: {
          type: 'json_schema',
          name: 'roleplay_semantic_analysis',
          strict: true,
          schema: createRoleplayAnalysisSchema(analysisContext),
        },
      },
    },
  }
}

export async function analyzeWithOpenAI(
  request,
  {
    client,
    model = process.env.OPENAI_MODEL || DEFAULT_OPENAI_MODEL,
  } = {},
) {
  const resolvedClient = client || createDefaultClient()
  const { analysisContext, params } = createOpenAiAnalysisRequest(request, model)

  try {
    const response = await resolvedClient.responses.create(params)
    if (!response.output_text) {
      throw new ModelServiceError('Model returned no structured output', 'EMPTY_MODEL_OUTPUT')
    }

    let parsed
    try {
      parsed = JSON.parse(response.output_text)
    } catch (error) {
      throw new ModelServiceError('Model output was not valid JSON', 'INVALID_MODEL_OUTPUT', error)
    }

    return normalizeModelOutput(parsed, analysisContext)
  } catch (error) {
    if (error instanceof ModelServiceError) throw error
    throw new ModelServiceError('OpenAI request failed', providerErrorCode(error, 'openai'), error)
  }
}

export { ModelServiceError }
