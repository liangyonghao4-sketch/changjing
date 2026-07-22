const CATEGORIES = [
  ['grammar', '语法'],
  ['wording', '用词与表达'],
  ['pronunciation', '发音'],
  ['natural_expression', '自然表达'],
]

function getFeedbackText(feedback) {
  if (typeof feedback === 'string') return feedback
  return feedback.suggestion || feedback.description || feedback.expected || '已记录一条语言反馈'
}

function SummaryLanguageFeedback({ languageResult }) {
  return (
    <section className="summary-section" aria-label="语言反馈">
      <h2><span>2</span>语言反馈</h2>
      <div className="summary-language-grid">
        {CATEGORIES.map(([key, label]) => {
          const feedbackItems = languageResult[key] || []
          return (
            <article key={key}>
              <strong>{label}</strong>
              {feedbackItems.length > 0 ? (
                <ul>{feedbackItems.map((item, index) => <li key={`${key}-${index}`}>{getFeedbackText(item)}</li>)}</ul>
              ) : <p>暂无重点反馈</p>}
            </article>
          )
        })}
      </div>
    </section>
  )
}

export default SummaryLanguageFeedback
