import { formatVocabularyDisplay } from '../utils/summaryVocabularyDisplay.js'

function SummaryReviewPanel({
  vocabularyResult,
  spellingResult,
  reviewItems,
  errors,
  vocabularyDisplayMap,
}) {
  const errorsById = new Map(errors.map((error) => [error.error_id, error]))
  const referencedErrors = reviewItems
    .map((item) => errorsById.get(item.error_id))
    .filter(Boolean)
  const reviewVocabularyIds = [...new Set([
    ...(vocabularyResult.wrong_words || []),
    ...(vocabularyResult.needs_review || []),
  ])]
  const reviewVocabularyLabels = [...new Set(
    reviewVocabularyIds.map((vocabId) => (
      formatVocabularyDisplay(vocabId, vocabularyDisplayMap) || '目标词汇'
    )),
  )]

  const getErrorTargetLabel = (error) => {
    const vocabularyLabel = formatVocabularyDisplay(error.target_id, vocabularyDisplayMap)
    if (vocabularyLabel) return vocabularyLabel
    if (error.type === 'vocabulary' || error.type === 'spelling') return '目标词汇'
    return error.target_id || error.type
  }

  return (
    <section className="summary-section" aria-label="词汇和拼写复习">
      <h2><span>3</span>词汇和拼写复习</h2>
      <div className="summary-learning-results">
        <article>
          <strong>词汇学习</strong>
          <p>{vocabularyResult.total_words} 个目标词</p>
          <small>首次认对 {vocabularyResult.first_try_correct} 个 · 复测认对 {vocabularyResult.retry_correct} 个</small>
          <div>需要复习：{reviewVocabularyLabels.length > 0 ? reviewVocabularyLabels.join('、') : '无'}</div>
        </article>
        <article>
          <strong>拼写训练</strong>
          <p>{spellingResult.total_items} 个句子填空</p>
          <small>首次正确 {spellingResult.first_try_correct} 个 · 重试正确 {spellingResult.retry_correct} 个</small>
          <div>显示答案 {spellingResult.revealed_answers} 次</div>
        </article>
      </div>

      {(spellingResult.mistakes.length > 0 || referencedErrors.length > 0) && (
        <div className="summary-review-items">
          <strong>需要加强</strong>
          {spellingResult.mistakes.map((mistake, index) => (
            <div key={`mistake-${index}`}>
              拼写：{mistake.user_input} → {mistake.answer || mistake.word}
            </div>
          ))}
          {referencedErrors.map((error) => (
            <div key={error.error_id}>
              {getErrorTargetLabel(error)}：{error.suggestion || error.description}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default SummaryReviewPanel
