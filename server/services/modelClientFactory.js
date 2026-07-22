import OpenAI from 'openai'
import { ProxyAgent, fetch as undiciFetch } from 'undici'

export function createOpenAiCompatibleClient({ apiKey, baseURL }) {
  const options = { apiKey }
  if (baseURL) options.baseURL = baseURL

  const proxyUrl = process.env.AI_HTTP_PROXY?.trim()
  if (proxyUrl) {
    options.fetch = undiciFetch
    options.fetchOptions = {
      dispatcher: new ProxyAgent(proxyUrl),
    }
  }

  return new OpenAI(options)
}
