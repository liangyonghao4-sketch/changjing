import { analyzeUserInputReal } from './realAiAdapter.js'

export const AI_SERVICE_MODES = Object.freeze({
  MOCK: 'mock',
  REAL: 'real',
})

export const AI_MOCK_SCENARIOS = Object.freeze({
  AUTO: 'auto',
  COMPLETE_TASKS: 'complete_tasks',
  PARTIAL_COMPLETION: 'partial_completion',
  CANNOT_UNDERSTAND: 'cannot_understand',
  ACKNOWLEDGE_SEATING: 'acknowledge_seating',
  ACKNOWLEDGE_MENU: 'acknowledge_menu',
})

function validateAnalysisRequest(request) {
  if (!request || typeof request !== 'object') {
    throw new Error('AI analysis request is required')
  }

  if (typeof request.user_input !== 'string') {
    throw new Error('user_input must be a string')
  }

  if (!request.current_state) {
    throw new Error('current_state is required')
  }

  if (!Array.isArray(request.active_tasks)) {
    throw new Error('active_tasks must be an array')
  }

  if (typeof request.context !== 'string') {
    throw new Error('context must be a string')
  }
}

function createTechnicalStatus() {
  return Object.freeze({
    status: 'ok',
    source: 'mock',
    error_code: null,
  })
}

function createMockResult({ entities = {}, intents = [], confidence, feedback = [] }) {
  return Object.freeze({
    extracted_entities: Object.freeze({ ...entities }),
    understood_intent: Object.freeze([...intents]),
    confidence,
    language_feedback: Object.freeze(feedback.map((item) => Object.freeze({ ...item }))),
    technical_status: createTechnicalStatus(),
  })
}

function analyzeConfiguredRestaurantTask(input, allowedIntents, acknowledgement) {
  const intents = []
  const entities = {}
  const has = (intent) => allowedIntents.has(intent)

  const numberWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }
  const numberWord = Object.keys(numberWords).find((word) => new RegExp(`\\b${word}\\b`).test(input))
  const numberDigit = input.match(/\b([1-6])\b/)
  const people = numberWord ? numberWords[numberWord] : Number(numberDigit?.[1]) || null

  if (has('provide_people_number') && people) {
    intents.push('provide_people_number')
    entities.people = people
  }
  if (has('request_table') && /\b(table|seat)\b/.test(input)) intents.push('request_table')
  if (has('state_seating_preference')) {
    if (/\b(window|by the window)\b/.test(input)) {
      intents.push('state_seating_preference')
      entities.seating_preference = 'window'
    } else if (/\b(any table|any seat|no preference|doesn(?:'|’)t matter|wherever)\b/.test(input)) {
      intents.push('state_seating_preference')
      entities.seating_preference = 'any'
    }
  }

  if (has('state_reservation_status') && /\b(reservation|reserved|booked|walk[ -]?in|no reservation)\b/.test(input)) {
    intents.push('state_reservation_status')
    entities.reservation_status = /\b(no reservation|walk[ -]?in)\b/.test(input) ? 'walk_in' : 'reserved'
  }
  if (has('provide_reservation_details') && (/\b(name is|under the name|reservation (?:is )?under)\b/.test(input) || people)) {
    intents.push('provide_reservation_details')
    if (people) entities.people = people
    const nameMatch = input.match(/(?:name is|under the name(?: of)?|reservation (?:is )?under)\s+([a-z]+)/)
    if (nameMatch) entities.name = nameMatch[1]
  }
  if (has('accept_waiting_arrangement') && (acknowledgement || /\b(wait|minutes?|no problem|that works)\b/.test(input))) {
    intents.push('accept_waiting_arrangement')
  }
  if (has('acknowledge_table_ready') && (acknowledgement || /\b(ready|follow you|let(?:'|’)s go)\b/.test(input))) {
    intents.push('acknowledge_table_ready')
  }

  if (has('ask_special') && /\b(special|today(?:'|’)s dish)\b/.test(input)) intents.push('ask_special')
  if (has('ask_recommendation') && /\b(recommend|recommendation|suggest|best dish)\b/.test(input)) intents.push('ask_recommendation')
  if (has('state_dietary_need') && /\b(allergy|allergic|vegetarian|vegan|no nuts?|gluten|dairy|not spicy)\b/.test(input)) {
    intents.push('state_dietary_need')
    entities.dietary_need = input.includes('vegetarian') ? 'vegetarian' : input
  }
  if (has('choose_suitable_item') && /\b(i(?:'|’)d like|i will have|i(?:'|’)ll have|choose|pasta|dessert|vegetarian dish)\b/.test(input)) {
    intents.push('choose_suitable_item')
    entities.food = input.includes('dessert') ? 'dessert' : input.includes('pasta') ? 'pasta' : 'selected_item'
  }

  if (has('choose_main_and_portion') && /\b(steak|chicken|small|large|portion)\b/.test(input)) {
    intents.push('choose_main_and_portion')
    if (/\b(steak|chicken)\b/.test(input)) entities.food = input.includes('chicken') ? 'chicken' : 'steak'
    if (/\b(small|large)\b/.test(input)) entities.portion = input.includes('large') ? 'large' : 'small'
  }
  if (has('specify_doneness') && /\b(rare|medium|medium rare|well[ -]?done)\b/.test(input)) {
    intents.push('specify_doneness')
    entities.doneness = input.match(/\b(medium rare|well[ -]?done|medium|rare)\b/)?.[1]
  }
  if (has('choose_side') && /\b(salad|fries|rice|vegetables?)\b/.test(input)) {
    intents.push('choose_side')
    entities.side = input.match(/\b(salad|fries|rice|vegetables?)\b/)?.[1]
  }
  if (has('choose_alternative') && /\b(instead|alternative|steak|chicken|salad|fries)\b/.test(input)) {
    intents.push('choose_alternative')
    entities.replacement_item = input.match(/\b(steak|chicken|salad|fries)\b/)?.[1] || 'alternative'
  }

  if (has('request_refill') && /\b(refill|more water|more juice|fill.*again)\b/.test(input)) {
    intents.push('request_refill')
    entities.drink = input.includes('juice') ? 'juice' : 'water'
  }
  if (has('request_table_item') && /\b(napkin|knife|spoon|fork|cutlery)\b/.test(input)) {
    intents.push('request_table_item')
    entities.table_item = input.match(/\b(napkin|knife|spoon|fork|cutlery)\b/)?.[1]
  }
  if (has('request_takeaway') && /\b(takeaway|to go|box|pack|take .* home|leftovers?)\b/.test(input)) intents.push('request_takeaway')
  if (has('acknowledge_takeaway') && (acknowledgement || /\b(got it|the bag|takeaway bag)\b/.test(input))) intents.push('acknowledge_takeaway')

  if (has('remove_ingredient') && /\b(no|without|remove|leave out|don(?:'|’)t want)\b[^.]*\bonion(s)?\b/.test(input)) {
    intents.push('remove_ingredient')
    entities.removed_item = 'onion'
  }
  if (has('add_extra') && /\b(extra|more|add|another)\b[^.]*\bsauce\b|\bsauce\b[^.]*\b(extra|please)\b/.test(input)) {
    intents.push('add_extra')
    entities.extra_item = 'sauce'
  }
  if (has('replace_side') && /\b(replace|change|swap|instead)\b[^.]*\b(salad|fries)\b|\bsalad\b[^.]*\binstead\b/.test(input)) {
    intents.push('replace_side')
    entities.replacement_item = input.includes('salad') ? 'salad' : 'fries'
  }
  if (has('confirm_modification') && /\b(yes|correct|right|that(?:'|’)s right|looks good|perfect|okay|ok)\b/.test(input)) {
    intents.push('confirm_modification')
  }

  if (has('report_wrong_dish') && /\bwrong\b[^.]*\bdish\b|\bdish\b[^.]*\bwrong\b|\bnot (?:my|the) dish\b|\bnot what i ordered\b/.test(input)) {
    intents.push('report_wrong_dish')
    entities.problem_item = 'dish'
  }
  if (has('report_missing_drink') && /\b(drink|water|juice)\b[^.]*(missing|not here|hasn(?:'|’)t arrived|didn(?:'|’)t arrive|have not received)|\bmissing\b[^.]*\b(drink|water|juice)\b/.test(input)) {
    intents.push('report_missing_drink')
    entities.missing_item = /\bwater\b/.test(input) ? 'water' : /\bjuice\b/.test(input) ? 'juice' : 'drink'
  }
  if (has('request_replacement') && /\b(replace|change it|new one|correct dish|bring another)\b/.test(input)) {
    intents.push('request_replacement')
  }
  if (has('confirm_resolution') && /\b(all good|fine now|okay now|problem solved|yes,? thank|that works|perfect)\b/.test(input)) {
    intents.push('confirm_resolution')
  }

  if (has('request_bill') && /\b(bill|check)\b/.test(input)) {
    intents.push('request_bill')
  }
  if (has('choose_payment_method') && /\b(card|cash)\b/.test(input)) {
    intents.push('choose_payment_method')
    entities.payment_method = input.includes('cash') ? 'cash' : 'card'
  }
  if (has('complete_payment') && /\b(done|paid|tapped|finished|here you go|payment complete)\b/.test(input)) {
    intents.push('complete_payment')
  }
  if (has('receive_receipt') && (acknowledgement || /\b(got it|goodbye|bye|have a nice day)\b/.test(input))) {
    intents.push('receive_receipt')
  }

  if (intents.length === 0) return null

  const directExpression = /\bgive me\b/.test(input)
  return createMockResult({
    entities,
    intents,
    confidence: intents.length > 1 ? 0.98 : 0.94,
    feedback: directExpression
      ? [{
          type: 'wording',
          severity: 'minor',
          description: 'The request is understandable but sounds too direct.',
          suggestion: 'Could I have that, please?',
          needs_review: false,
        }]
      : [],
  })
}

function analyzeAutomatically(request) {
  const input = request.user_input.trim().toLowerCase()
  const currentStateId = typeof request.current_state === 'string'
    ? request.current_state
    : request.current_state.state_id
  const numberWords = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }
  const numberWord = Object.keys(numberWords).find((word) => input.includes(word))
  const numberDigit = input.match(/\b([1-6])\b/)
  const people = numberWord ? numberWords[numberWord] : Number(numberDigit?.[1]) || null
  const acknowledgement = /\b(thank you|thanks|okay|ok|sure|all right|perfect|great)\b/.test(input)

  const activeRules = (() => {
    try {
      const context = JSON.parse(request.context)
      return Array.isArray(context?.active_task_rules) ? context.active_task_rules : []
    } catch {
      return []
    }
  })()
  const allowedIntents = new Set(activeRules.flatMap((rule) => rule.required_intents || []))

  const configuredTaskResult = analyzeConfiguredRestaurantTask(input, allowedIntents, acknowledgement)
  if (configuredTaskResult) return configuredTaskResult

  if ([...allowedIntents].some((intent) => (
    ['ready_to_order', 'order_food', 'order_drink', 'confirm_order'].includes(intent)
  ))) {
    const intents = []
    const entities = {}
    const foodMatches = ['meal', 'soup', 'chicken', 'rice'].filter((food) => (
      new RegExp(`\\b${food}\\b`).test(input)
    ))
    const drinkMatches = ['water', 'juice'].filter((drink) => (
      new RegExp(`\\b${drink}\\b`).test(input)
    ))
    const orderingExpression = /\b(ready|order|would like|i(?:'|’)d like|i(?:'|’)ll have|can i have)\b/.test(input)
    const confirmation = /\b(yes|correct|right|that(?:'|’)s right|okay|ok|perfect)\b/.test(input)

    if (allowedIntents.has('ready_to_order') && orderingExpression) intents.push('ready_to_order')
    if (allowedIntents.has('order_food') && foodMatches.length > 0) {
      intents.push('order_food')
      entities.food = foodMatches
    }
    if (allowedIntents.has('order_drink') && drinkMatches.length > 0) {
      intents.push('order_drink')
      entities.drink = drinkMatches
    }
    if (allowedIntents.has('confirm_order') && confirmation) intents.push('confirm_order')

    if (intents.length > 0) {
      const directExpression = /\bgive me\b/.test(input)
      return createMockResult({
        entities,
        intents,
        confidence: intents.length > 1 ? 0.98 : 0.94,
        feedback: directExpression
          ? [{
              type: 'wording',
              severity: 'minor',
              description: 'The request is understandable but sounds too direct.',
              suggestion: 'I would like chicken, please.',
              needs_review: false,
            }]
          : [],
      })
    }
  }

  if (currentStateId === 'state_001') {
    const intents = []
    const entities = {}

    if (people) {
      entities.people = people
      intents.push('provide_people_number')
    }

    if (/\b(table|seat)\b/.test(input)) intents.push('request_table')

    if (intents.length > 0) {
      const needsWordingFeedback = /\bone table for me\b/.test(input)
      return createMockResult({
        entities,
        intents,
        confidence: intents.length === 2 ? 0.98 : 0.92,
        feedback: needsWordingFeedback
          ? [{ type: 'wording', severity: 'minor', suggestion: 'A table for one, please.' }]
          : [],
      })
    }
  }

  if (currentStateId === 'state_002' && acknowledgement) {
    return createMockResult({ intents: ['acknowledge_seating'], confidence: 0.96 })
  }

  if (currentStateId === 'state_003' && acknowledgement) {
    return createMockResult({ intents: ['acknowledge_menu'], confidence: 0.96 })
  }

  return createMockResult({ confidence: 0.18 })
}

export function analyzeUserInputMock(request, scenario = AI_MOCK_SCENARIOS.CANNOT_UNDERSTAND) {
  validateAnalysisRequest(request)

  switch (scenario) {
    case AI_MOCK_SCENARIOS.AUTO:
      return analyzeAutomatically(request)

    case AI_MOCK_SCENARIOS.COMPLETE_TASKS:
      return createMockResult({
        entities: { people: 1 },
        intents: ['provide_people_number', 'request_table'],
        confidence: 0.98,
        feedback: [],
      })

    case AI_MOCK_SCENARIOS.PARTIAL_COMPLETION:
      return createMockResult({
        entities: { people: 1 },
        intents: ['provide_people_number'],
        confidence: 0.92,
        feedback: [
          {
            type: 'wording',
            severity: 'minor',
            suggestion: 'A table for one, please.',
          },
        ],
      })

    case AI_MOCK_SCENARIOS.CANNOT_UNDERSTAND:
      return createMockResult({
        entities: {},
        intents: [],
        confidence: 0.18,
        feedback: [],
      })

    case AI_MOCK_SCENARIOS.ACKNOWLEDGE_SEATING:
      return createMockResult({
        intents: ['acknowledge_seating'],
        confidence: 0.96,
      })

    case AI_MOCK_SCENARIOS.ACKNOWLEDGE_MENU:
      return createMockResult({
        intents: ['acknowledge_menu'],
        confidence: 0.96,
      })

    default:
      throw new Error(`Unknown AI mock scenario: ${scenario}`)
  }
}

/**
 * Unified asynchronous AI analysis boundary.
 * Providers return analysis only. Task completion remains owned by Task State Machine.
 */
export async function analyzeInput(request, options = {}) {
  validateAnalysisRequest(request)

  const mode = options.mode
    || import.meta.env?.VITE_AI_SERVICE_MODE
    || AI_SERVICE_MODES.MOCK

  if (mode === AI_SERVICE_MODES.MOCK) {
    const scenario = options.mockScenario || AI_MOCK_SCENARIOS.AUTO
    return analyzeUserInputMock(request, scenario)
  }

  if (mode === AI_SERVICE_MODES.REAL) {
    const configuredTimeout = Number(import.meta.env?.VITE_AI_SERVICE_TIMEOUT_MS)
    return analyzeUserInputReal(request, {
      endpoint: options.endpoint
        || import.meta.env?.VITE_AI_SERVICE_ENDPOINT
        || '/api/ai/analyze',
      timeoutMs: options.timeoutMs
        || (Number.isFinite(configuredTimeout) && configuredTimeout > 0 ? configuredTimeout : 15000),
      fetchImpl: options.fetchImpl,
    })
  }

  throw new Error(`Unknown AI service mode: ${mode}`)
}

// Backward-compatible name used by the existing Roleplay module.
export async function analyzeUserInput(request, options = {}) {
  return analyzeInput(request, options)
}
