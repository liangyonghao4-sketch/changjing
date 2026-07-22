# 课程音频资源目录规范

课程音频统一保存在 `assets/audio/`，并按“场景 / Lesson / 音频类型”组织：

```text
assets/audio/
└── restaurant/
    ├── lesson-01/
    │   ├── vocabulary/   # 单词发音，供 Scene、Recognition 等模块复用
    │   └── spelling/     # Spelling 完整句子音频
    └── lesson-02/
        ├── vocabulary/   # Lesson 2 的 7 个目标词音频
        └── spelling/     # Lesson 2 的 7 个对话填空句子音频
```

## 路径与命名规则

- `lesson.json` 保存相对项目根目录的音频路径，不使用本机绝对路径。
- 单词音频通过现有的 `vocabulary[].pronunciation.audio_path` 引用。
- 文件和目录使用小写英文；多个单词使用连字符连接。
- V1.0 单词音频使用 `en-US` 美式英语和 WAV 格式。
- 音频播放统一通过 `src/audio/courseAudio.js`，页面不得自行拼接或修改课程音频数据。
- Spelling 句子音频复用同一播放接口，并由各课 `spelling.dialogues[].items[].audio` 引用。
