import { speakCourseText, stopSpeechSynthesis } from './speechSynthesis.js'

const courseAudioModules = import.meta.glob('../../assets/audio/**/*.wav', {
  eager: true,
  import: 'default',
  query: '?url',
})

const courseAudioUrls = Object.fromEntries(
  Object.entries(courseAudioModules).map(([modulePath, url]) => [
    modulePath.replace(/^\.\.\/\.\.\//, ''),
    url,
  ]),
)

let activeAudio = null
let activeObjectUrl = null
let activeCancel = null

export function resolveCourseAudioUrl(audioPath) {
  if (!audioPath || typeof audioPath !== 'string') return null

  if (/^(https?:)?\/\//.test(audioPath) || audioPath.startsWith('data:')) {
    return audioPath
  }

  const normalizedPath = audioPath.replace(/^\.?\//, '')
  return courseAudioUrls[normalizedPath] || null
}

export function stopCourseAudio() {
  stopSpeechSynthesis()
  if (activeAudio) {
    activeAudio.pause()
    activeAudio.currentTime = 0
  }
  activeCancel?.()
  activeCancel = null
  activeAudio = null
  if (activeObjectUrl) {
    URL.revokeObjectURL(activeObjectUrl)
    activeObjectUrl = null
  }
}

export async function playCourseAudioWithFallback(audioPath, {
  fallbackText,
  language = 'en-US',
} = {}) {
  try {
    await playCourseAudio(audioPath)
    return 'audio_file'
  } catch (audioError) {
    try {
      await playCourseAudioFromMemory(audioPath)
      return 'audio_blob'
    } catch {
      if (!fallbackText) throw audioError
      return speakCourseText(fallbackText, { language })
    }
  }
}

function playAudioUrl(audioUrl, audioPath, objectUrl = null, timeoutMs = 15000) {
  stopCourseAudio()

  const audio = new Audio(audioUrl)
  activeAudio = audio
  activeObjectUrl = objectUrl

  return new Promise((resolve, reject) => {
    let settled = false

    const finish = (callback, value) => {
      if (settled) return
      settled = true
      clearTimeout(timeoutId)
      if (activeAudio === audio) activeAudio = null
      if (activeCancel === cancel) activeCancel = null
      if (activeObjectUrl === objectUrl && objectUrl) {
        URL.revokeObjectURL(objectUrl)
        activeObjectUrl = null
      }
      callback(value)
    }
    const cancel = () => finish(reject, new Error(`Course audio playback stopped: ${audioPath}`))
    const timeoutId = setTimeout(
      () => finish(reject, new Error(`Course audio playback timed out: ${audioPath}`)),
      timeoutMs,
    )
    activeCancel = cancel

    audio.addEventListener('ended', () => finish(resolve), { once: true })
    audio.addEventListener(
      'stalled',
      () => finish(reject, new Error(`Course audio playback stalled: ${audioPath}`)),
      { once: true },
    )
    audio.addEventListener(
      'error',
      () => finish(reject, new Error(`Unable to play course audio: ${audioPath}`)),
      { once: true },
    )

    audio.play().catch((error) => finish(reject, error))
  })
}

export async function playCourseAudioFromMemory(audioPath) {
  const audioUrl = resolveCourseAudioUrl(audioPath)

  if (!audioUrl) {
    throw new Error(`Course audio is unavailable: ${audioPath || 'empty path'}`)
  }

  const response = await fetch(audioUrl)
  if (!response.ok) {
    throw new Error(`Unable to load course audio: ${response.status}`)
  }
  const objectUrl = URL.createObjectURL(await response.blob())
  return playAudioUrl(objectUrl, audioPath, objectUrl)
}

export function playCourseAudio(audioPath) {
  const audioUrl = resolveCourseAudioUrl(audioPath)

  if (!audioUrl) {
    return Promise.reject(new Error(`Course audio is unavailable: ${audioPath || 'empty path'}`))
  }

  return playAudioUrl(audioUrl, audioPath)
}
