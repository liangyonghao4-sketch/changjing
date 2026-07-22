# Recognition 模块设计

## 一、模块目标

Recognition（认词训练）用于验证用户是否能够听懂并识别本课目标英文词。它承接 Scene 的场景词汇学习，为后续 Spelling 与 AI Roleplay 提供词汇掌握信息。

Recognition 不是考试，也不产生综合分数、排名或用户比较。它记录的是词汇识别表现，不能替代现实交流任务，也不能直接决定课程是否通过。

已确认原则：

- 现实任务完成度与语言准确度分离。
- 认词结果属于词汇学习表现，不改变 `task_results`、AI 任务状态或 `lesson_status` 的现实任务判定。
- 课程配置和用户结果分离：`lesson.json` 只描述训练内容，`lesson_result` 只保存实际表现。

## 二、用户学习流程

```text
Scene 词汇学习
  ↓
进入 Recognition
  ↓
播放英文发音，并显示场景/英文提示
  ↓
用户从四个英文选项中识别
  ↓
提交答案
  ↓
判断结果并给予当题反馈
  ↓
记录学习状态
  ↓
完成首轮后，仅复测错误词一次
```

### 1. 进入条件

用户从 Scene 的“开始认词确认”进入 Recognition。Scene 已查看状态可用于界面提示，但不作为进入门槛；用户不必查看完全部热点才可开始认词。

### 2. 单题交互

每题必须：

1. 播放目标单词的美式英语发音。
2. 显示 4 个英文单词选项。
3. 允许用户选择 1 个选项后提交。
4. 答对时显示确认并进入下一题。
5. 首次答错时显示正确单词、播放正确发音，并保存该词为待复测词。

中文不作为答题选项；场景图片或场景提示仅帮助用户回忆词汇语境，不能把正确答案直接写入题面。

## 三、数据输入

Recognition 通过 Learning Engine 读取既有 `lesson.json`，不直接修改课程配置。

### 1. vocabulary

读取 `content.vocabulary` 中的：

- `vocab_id`：题目与结果关联的唯一标识。
- `word`：正确英文选项。
- `translation`：仅用于答后反馈、复习和中文界面展示，不作为选项文本。
- `pronunciation.accent`：发音语言设置。
- `pronunciation.audio_path`：正式音频存在时的播放路径；为空时由已确认的音频预留方案处理。
- `recognition_required`：是否纳入认词训练。
- `presentation_stage`、`learning_role`、`related_phrases`：用于构建场景提示和干扰项筛选的课程语境。

### 2. recognition 配置

读取 `content.recognition` 中的：

- `mode`：当前为 `listen_and_choose_word`。
- `target_vocab_ids`：本模块题目范围与标准题目数量。
- `distractor_words`：只用于四选一的A1常见英文干扰词池，不属于本课目标词，也不写入用户词汇结果。
- `options_per_question`：当前为 4。
- `retry_wrong_words_once`：当前为 `true`。
- `second_wrong_action`：当前为 `needs_review`。

### 3. scene 相关信息

读取 `content.scene` 中的 `scene_id`、`scene_name`、`description`、`image_path`、`visible_words` 与 `hotspots`。

Scene 信息只用于维持场景上下文、提供无答案泄露的视觉提示，并确定图片中已经学习的 7 个场景词。Recognition 只测试这 7 个词；在对话中学习的 `people`、`welcome`、`please` 不进入 Recognition。正确答案仍以 `target_vocab_ids` 和 Vocabulary 数据为准。

## 四、题目与随机规则

### 1. 题目数量

题目数量等于 `target_vocab_ids` 的数量。Restaurant Lesson 1 当前为 7 题，只覆盖 Scene 已学习的 7 个场景词。

### 2. 首轮顺序

首轮题目顺序在每次新尝试开始时随机。一个目标词在首轮只出现一次。

### 3. 选项规则

- 每题固定 4 个英文选项：1 个正确答案和 3 个干扰项。
- 正确答案位置每题随机，不能固定在同一位置。
- 每题至少1个干扰项来自 `distractor_words`，其余干扰项可来自另外6个场景目标词或外部干扰词池。
- `people`、`welcome`、`please` 不能作为干扰项提前出现。
- 外部干扰词必须是A1常见词，只用于辨别，不计入本课学习结果和重点复习。
- 同一题中不得出现重复选项。
- 不显示中文选项，不以中文翻译代替英文识别。

### 4. 已掌握词处理

首轮答对的词标记为本次 `first_try_correct`，不在本次 Recognition 中重复出题。它们仍是本课词汇的一部分，不因单次答对而从后续拼写、AI 对话或复习系统中永久移除。

## 五、错误处理与复测规则

### 1. 首次错误

用户首次选错时：

- 记录该目标词首次未识别。
- 显示正确答案并再次播放正确发音。
- 将该词加入错误词队列。
- 继续下一题，不在当题无限重复。

### 2. 错误词复测

首轮结束后，仅将错误词按随机顺序复测一次。复测时仍使用 4 个英文选项，正确答案位置随机。

- 复测答对：记录为 `retry_correct`，不进入重点复习。
- 复测仍错：记录为 `wrong_words` 和 `needs_review`，进入重点复习；不继续重复测试。

### 3. 错误记录边界

识别失败是词汇学习表现，不是 AI 对话语言错误，也不影响现实任务完成度。需要复习的认词错误应按照已有错误与复习规则关联，复习项引用既有词汇或错误记录，不重复保存相同错误内容。

## 六、跳过与中断规则

1. Recognition 不提供单题跳过：每题必须选择一个英文选项，避免将未知词误记为已掌握。
2. 用户可在模块外主动离开课程；此时学习生命周期按既有规则保存最近一次已提交结果，课程状态为 `interrupted`。
3. 未提交选择、页面刷新、关闭页面或网络中断不计为答错，也不生成词汇错误。
4. 恢复学习时回到最近一次成功保存的位置；不恢复到未提交题目，不重复统计已经提交的答案。

## 七、技术异常规则

以下情况属于技术异常，不属于语言或词汇错误：

- 音频资源加载失败。
- 浏览器音频播放失败。
- 网络异常。
- 页面刷新或应用异常退出。

处理方式：保存已提交进度，提供重试播放或恢复学习；未成功提交的题目不写入错误记录、`wrong_words`、`needs_review` 或复习项。由于 Recognition 是选择题，本模块不产生 ASR、发音识别或语法错误。

## 八、数据输出与结果映射

### 1. 模块过程输出：recognition_result

Learning Engine 可在模块运行期间使用临时 `recognition_result`，用于页面状态与模块间传递。它至少包含：

```json
{
  "total_words": 7,
  "first_try_correct": 5,
  "retry_correct": 1,
  "wrong_words": ["vocab_entrance"],
  "needs_review": ["vocab_entrance"]
}
```

`recognition_result` 是模块接口结果，不是新的持久化 `lesson_result` 顶层字段。

### 2. 持久化结果：vocabulary_result

根据既有 [`lesson-result-template.json`](../../data/schemas/lesson-result-template.json)，Recognition 完成后由 Learning Engine 将上述结果写入：

`lesson_result.vocabulary_result`

字段映射如下：

| recognition_result | vocabulary_result | 说明 |
|---|---|---|
| `total_words` | `total_words` | 本课认词目标词总数。 |
| `first_try_correct` | `first_try_correct` | 首轮答对数量。 |
| `retry_correct` | `retry_correct` | 错误词复测后答对数量。 |
| `wrong_words` | `wrong_words` | 复测后仍未掌握的词汇 ID。 |
| `needs_review` | `needs_review` | 需要进入重点复习的词汇 ID。 |

本次不新增 `lesson_result.recognition_result`，也不修改 `lesson-result-template.json`。`lesson_result` 中的 `vocabulary_result` 即是 Recognition 的持久化学习结果。

### 3. 学习状态与 Summary

Recognition 的当前题号、首轮/复测阶段、已提交答案和待复测词属于学习过程状态；完成后按用户结果生命周期规范保存。Summary 读取 `lesson_result.vocabulary_result` 展示目标词数量、首次正确、复测正确和需要复习词，不重新判断 Recognition 结果。

## 九、验收标准

- 只测试 `target_vocab_ids` 指定的全部目标词。
- 每题播放英文发音并显示 4 个英文选项。
- 首轮题序随机，正确答案位置随机。
- 首次错误显示正确答案并记录；错误词仅复测一次。
- 第二次仍错进入重点复习，不无限重复。
- 过程结果与持久化结果映射清晰，且不新增或修改已有 JSON 结构。
- 技术异常、未提交答案和中断不计为词汇错误。
- 不产生综合分数、排名、考试模式，也不以 Recognition 表现否定已完成的现实任务。
