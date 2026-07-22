import { resolveSceneImageUrl } from '../data/assetResolver.js'

function SceneImage({ scene, vocabulary, selectedWord, onSelect }) {
  const vocabularyByWord = new Map(vocabulary.map((item) => [item.word, item]))
  const imageUrl = resolveSceneImageUrl(scene.image_path)

  return (
    <div className="scene-image-wrap">
      {imageUrl && <img className="scene-image" src={imageUrl} alt={scene.description} />}
      <div className="hotspot-layer">
        {scene.hotspots.map((hotspot, index) => {
          const word = vocabularyByWord.get(hotspot.word)
          if (!word) return null

          return (
            <div className="hotspot-anchor" key={word.vocab_id}>
              <button
                className={`hotspot-hit-area ${selectedWord?.word === word.word ? 'selected' : ''}`}
                type="button"
                onClick={() => onSelect(word)}
                aria-label={`Learn ${word.word}`}
                style={{
                  left: `${hotspot.x}%`,
                  top: `${hotspot.y}%`,
                  width: `${hotspot.width}%`,
                  height: `${hotspot.height}%`,
                }}
              />
              {hotspot.label_position?.visible && (
                <button
                  className={`vocabulary-hotspot ${selectedWord?.word === word.word ? 'selected' : ''}`}
                  type="button"
                  onClick={() => onSelect(word)}
                  aria-label={`Learn ${word.word}`}
                  style={{
                    left: `${hotspot.label_position.x}%`,
                    top: `${hotspot.label_position.y}%`,
                  }}
                >
                  <span className="hotspot-number">{index + 1}</span>
                  <span className="hotspot-copy">
                    <strong>{word.translation}</strong>
                    <b>{word.word}</b>
                    {word.pronunciation?.ipa && <small>{word.pronunciation.ipa}</small>}
                  </span>
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default SceneImage
