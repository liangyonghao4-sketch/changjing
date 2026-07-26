import UiIcon from './UiIcon.jsx'

function RoleplayInputBar({
  value,
  onChange,
  onSend,
  onVoice,
  disabled,
  voiceActive,
  voiceSupported,
}) {
  const sendDisabled = disabled || !value.trim()

  return (
    <form
      className="roleplay-input-bar"
      aria-label="Roleplay 输入操作"
      onSubmit={(event) => {
        event.preventDefault()
        if (!sendDisabled) onSend()
      }}
    >
      <input
        aria-label="输入英文回应"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        placeholder="输入你的英文回应"
        type="text"
        value={value}
      />
      <button className="roleplay-send-button" disabled={sendDisabled} type="submit"><UiIcon name="send" size={19}/>发送</button>
      <button
        className={`roleplay-voice-button${voiceActive ? ' active' : ''}`}
        disabled={disabled || !voiceSupported}
        onClick={onVoice}
        type="button"
        aria-label={voiceSupported ? '开始英语语音输入' : '当前浏览器不支持语音输入'}
        title={voiceSupported ? '使用麦克风输入英语' : '当前浏览器不支持语音识别'}
      >
        <UiIcon name="mic" size={20}/>{voiceActive ? '录音中' : '语音'}
      </button>
    </form>
  )
}

export default RoleplayInputBar
