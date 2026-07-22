export function createVocabularyDisplayMap(vocabulary = []) {
  return new Map(vocabulary.map((item) => [item.vocab_id, {
    word: item.word,
    translation: item.translation,
  }]))
}

export function formatVocabularyDisplay(vocabId, vocabularyDisplayMap) {
  const vocabulary = vocabularyDisplayMap?.get?.(vocabId)
  if (!vocabulary) return null

  return vocabulary.translation
    ? `${vocabulary.word}（${vocabulary.translation}）`
    : vocabulary.word
}
