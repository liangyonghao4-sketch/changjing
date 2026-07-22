import { RECOGNITION_PHASES } from '../engine/recognitionEngine.js'
import UiIcon from './UiIcon.jsx'

function RecognitionStatusPanel({ totalQuestions, questionNumber, phase }) {
  const isRetry = phase === RECOGNITION_PHASES.RETRY_ROUND
  const isCompleted = phase === RECOGNITION_PHASES.COMPLETED

  return (
    <aside className="recognition-status-panel" aria-label="认词进度">
      <div className="recognition-status-title"><span><UiIcon name="target" size={30}/></span><strong>{isCompleted ? '认词训练完成' : `第 ${questionNumber} / ${totalQuestions} 题`}</strong></div>
      <div className="recognition-round">{isRetry ? '错误词复测' : '第一轮识别'}</div>
      <div className="recognition-status-divider" />
      <div className="recognition-tip">
        <span><UiIcon name="bulb" size={28}/></span>
        <div>
          <strong>小提示</strong>
          <p>选错的单词会在本轮结束后再为你复习一次哦。</p>
        </div>
      </div>
    </aside>
  )
}

export default RecognitionStatusPanel
