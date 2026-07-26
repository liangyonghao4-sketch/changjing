const STRATEGIES = Object.freeze([
  {
    id: 'request_repeat',
    pattern: /\b(repeat|say (?:that|it) again|come again|pardon)\b/i,
  },
  {
    id: 'request_slow',
    pattern: /\b(speak|talk|say it)\b.*\b(slow|slowly|slower)\b|\btoo fast\b/i,
  },
])

export function detectCommunicationStrategy(input) {
  const normalizedInput = typeof input === 'string' ? input.trim() : ''
  if (!normalizedInput) return null
  return STRATEGIES.find((strategy) => strategy.pattern.test(normalizedInput))?.id || null
}

