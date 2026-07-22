import { useMemo, useState } from 'react'
import SceneImage from '../components/SceneImage.jsx'
import WordCard from '../components/WordCard.jsx'
import LessonShell from '../components/LessonShell.jsx'
import { playCourseAudioWithFallback } from '../audio/courseAudio.js'

function ScenePage({ lessonData, onComplete, onSkip }) {
  const lesson = lessonData.lesson
  const scene = lessonData.getScene()
  const vocabulary = lessonData.getVocabulary()
  const [selectedWord, setSelectedWord] = useState(null)
  const [viewedWords, setViewedWords] = useState(() => new Set())

  const sceneVocabulary = useMemo(
    () => scene.visible_words
      .map((visibleWord) => vocabulary.find((item) => item.word === visibleWord))
      .filter(Boolean),
    [scene.visible_words, vocabulary],
  )
  const dialogueWordCount = vocabulary.length - sceneVocabulary.length

  const selectWord = (word) => {
    setSelectedWord(word)
    setViewedWords((current) => new Set(current).add(word.word))
  }

  const playWord = async (word) => {
    selectWord(word)

    try {
      await playCourseAudioWithFallback(word.pronunciation?.audio_path, {
        fallbackText: word.word,
        language: word.pronunciation?.accent || 'en-US',
      })
    } catch {
      // Selecting the word remains available if browser audio is unavailable.
    }
  }

  return (
    <LessonShell
      className="scene-page"
      lesson={lesson}
      step={1}
      footer={(
        <>
          <button className="primary-action" type="button" onClick={() => onComplete?.()}>开始认词确认</button>
          <button className="secondary-action" type="button" onClick={() => onSkip?.()}>跳过，进入下一步</button>
          <span className="viewed-count">已查看 {viewedWords.size}/{sceneVocabulary.length} 个场景词汇</span>
        </>
      )}
    >
        <div className="scene-content">
          <SceneImage scene={scene} vocabulary={sceneVocabulary} selectedWord={selectedWord} onSelect={playWord} />
          <WordCard
            dialogueWordCount={dialogueWordCount}
            vocabulary={sceneVocabulary}
            selectedWord={selectedWord}
            viewedWords={viewedWords}
            onSelect={playWord}
            onPlay={playWord}
          />
        </div>
    </LessonShell>
  )
}

export default ScenePage
