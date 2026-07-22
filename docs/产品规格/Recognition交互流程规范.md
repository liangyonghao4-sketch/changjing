# Recognition 交互流程规范

## 一、目的与边界

本规范定义 Restaurant Lesson 1 MVP 中 Recognition（认词训练）页面的进入方式、单题交互、反馈、完成节奏和结果数据流。

Recognition 用于帮助用户确认“能否听到英文词并识别对应英文单词”。它不是考试页面，不显示综合分数、百分比排名、用户比较或考试评价。它的结果是词汇学习表现，不能修改现实任务完成度、AI 任务状态或课程通关判断。

本规范补充 [`Recognition模块设计.md`](Recognition模块设计.md)，不修改 `lesson.json` 或 `lesson-result-template.json` 的结构。

## 二、页面进入条件

### 1. 正常进入

Scene 页面是 Recognition 的前置模块。用户点击 Scene 页面底部“开始认词确认”后，Learning Engine 保存当前 Scene 页面学习状态，并切换到 Recognition。

### 2. 跳过 Scene 词汇查看

用户点击 Scene 页面“跳过，进入下一步”时，不把未查看热点记为答错，也不生成用户结果。Learning Engine 保存当前 Scene 页面状态后，直接进入 Recognition。

Scene 的词汇查看数量只用于提示学习进度，不是进入 Recognition 的前提；Recognition 只测试 Scene 中已经学习的 7 个场景词。3 个对话词在后续 Spelling 与 Roleplay 中学习和练习。

### 3. 恢复进入

若用户在 Recognition 中退出或发生技术中断，下次选择继续学习时，按用户结果生命周期规范回到最近一次已成功保存的题目状态。未提交的选项不计作一次答题，也不记录为错误。

## 三、页面单题完整流程

```text
显示题目状态与场景提示
  ↓
自动播放目标英文发音
  ↓
用户可再次点击播放
  ↓
用户选择一个英文选项
  ↓
提交答案
  ↓
判断正确 / 错误
  ↓
展示当题反馈
  ↓
用户点击“下一题”进入下一题
```

### 1. 显示内容

每题页面显示：

- 当前题号与本轮进度，例如“第 3 题 / 共 7 题”。
- 与当前 Lesson 对应的场景标题或低干扰场景提示。
- 音频播放入口。
- 4 个英文单词选项。
- 提交前的选择状态。

题面不能直接显示正确单词、中文释义或会泄露答案的热点标签。中文仅在答后反馈与复习内容中使用。

### 2. 音频播放

进入题目后自动播放目标词的美式英语发音。用户可以点击播放按钮重复听取，不限制重播次数。

正式词汇音频存在时使用 `pronunciation.audio_path`；当前路径为空时使用既定音频预留方案。音频无法播放时展示“请重试播放”的技术提示，不能把播放失败判为用户错误。

### 3. 选择与提交

- 用户在 4 个英文选项中选择 1 个。
- 未选择时不能提交。
- 已选择但未提交时，用户可以更换选择，不产生结果记录。
- 提交后锁定本题选项，避免重复写入同一次结果。

### 4. 答案判断

提交后由 Learning Engine 比较所选 `vocab_id` 与当前题目的正确 `vocab_id`。Recognition 为确定性选择题，不需要 AI 语义判断。

## 四、题目生成规则

### 1. 正确答案来源

正确答案只来自：

`lesson.json → content.recognition.target_vocab_ids`

系统再根据对应的 `content.vocabulary.vocab_id` 读取 `word`。Restaurant Lesson 1 的首轮覆盖其中 7 个场景目标词，每个词仅出现一次。

### 2. 错误选项来源

错误选项从另外6个场景目标词和课程配置的A1常见外部干扰词池中选择，不能使用尚未学习的3个对话词。每题构成为：

- 1 个正确英文单词。
- 3 个不重复的错误英文单词。
- 至少1个错误选项来自外部干扰词池。

外部干扰项只使用课程配置中的A1常见词，不作为本课学习内容；不得临时生成陌生词，不得出现空选项、重复选项或中文选项。

### 3. 随机规则

- 每次新学习尝试开始时，首轮题目顺序随机。
- 每题 4 个选项的位置随机，正确答案不能固定在同一位置。
- 干扰项组合随机，但必须满足同题不重复。
- 错误词复测轮的题目顺序和选项位置重新随机。

### 4. 避免连续重复

- 同一目标词在首轮只出现一次，因此首轮不存在同一题连续重复。
- 复测仅在首轮全部结束后开始；同一错误词不会紧接其首轮题目再次出现。
- 在候选池足够时，连续题目避免重复使用完全相同的 3 个干扰项组合，降低机械记忆。
- 随机规则不得改变目标词范围、题目数量或“错误词只复测一次”的已确认规则。

## 五、答题反馈

### 1. 正确反馈

用户答对后：

- 清楚标识所选英文单词为正确。
- 显示简短正向确认，例如“答对了”。
- 可再次播放该词发音。
- 显示“下一题”操作。

首次答对时写入本次 Recognition 的 `first_try_correct`；复测答对时写入 `retry_correct`。页面不显示累计分数、分数动画或排名。

### 2. 错误反馈

用户答错后：

- 清楚标识本次选择未正确匹配音频。
- 显示正确英文单词，不在认词反馈中提供中文答案。
- 播放或提供正确发音播放入口。
- 使用“正确答案是 ……”和“再听一次”等学习反馈，不使用“失败”“低分”或贬低性表达。
- 显示“下一题”操作，不在当题要求无限重答。

首次错误将目标词加入待复测队列；复测仍错时加入重点复习。错误反馈用于学习和复习，不改变现实任务完成情况。

## 六、完成与复测规则

### 1. 首轮完成

用户依次提交 `target_vocab_ids` 中全部 7 个场景词的答案后，首轮结束。每个目标词均获得一次已提交结果。

### 2. 无错误情况

若首轮 7 题全部答对，Recognition 直接完成，进入 Spelling 的准备状态。此处只定义流程边界，不实现 Spelling 页面或跳转代码。

### 3. 有错误情况

若首轮存在错误：

1. 页面进入“再确认一次”阶段。
2. 只出示首轮错误词，每词复测一次。
3. 复测答对的词记录为 `retry_correct`。
4. 复测仍错的词写入 `wrong_words` 与 `needs_review`。
5. 全部待复测词处理完毕后，Recognition 完成。

不因单词错误无限循环；复测后仍错的词留给重点复习系统处理。

## 七、过程数据与 lesson_result 数据流

```text
lesson.json
  ↓
Recognition 页面题目状态
  ↓
Recognition 过程结果（recognition_result）
  ↓
Learning Engine 汇总与保存
  ↓
lesson_result.vocabulary_result
  ↓
Summary / 重点复习
```

### 1. 过程状态

Recognition 过程保存但不写入课程配置的数据包括：

- 当前轮次：首轮或复测。
- 当前题号。
- 已提交题目与选择结果。
- 首轮错误词队列。
- 已完成数量。

这些是可恢复的学习进度。未提交选择、音频失败、网络失败和页面异常不写入错误统计。

### 2. 模块结果

Recognition 完成后生成临时模块结果：

```json
{
  "total_words": 7,
  "first_try_correct": 5,
  "retry_correct": 1,
  "wrong_words": ["vocab_entrance"],
  "needs_review": ["vocab_entrance"]
}
```

### 3. 持久化映射

Learning Engine 将模块结果写入既有字段：

`lesson_result.vocabulary_result`

| 模块过程数据 | lesson_result 字段 | 含义 |
|---|---|---|
| `total_words` | `vocabulary_result.total_words` | 全部认词目标数量。 |
| `first_try_correct` | `vocabulary_result.first_try_correct` | 首轮正确数量。 |
| `retry_correct` | `vocabulary_result.retry_correct` | 复测后正确数量。 |
| `wrong_words` | `vocabulary_result.wrong_words` | 复测仍错误的词汇 ID。 |
| `needs_review` | `vocabulary_result.needs_review` | 需要重点复习的词汇 ID。 |

`recognition_result` 仅为模块过程/接口名称，不新增为 `lesson_result` 顶层字段。Summary 仅读取既有 `vocabulary_result`，不重新计算正确与错误。

## 八、验收要点

- Scene 的两个底部入口都可进入 Recognition，但不把未查看 Scene 热点记录为错误。
- 每题遵循“播放 → 选择 → 提交 → 反馈 → 下一题”的固定节奏。
- 题目只覆盖 Scene 已学习的 7 个场景词；每题 4 个英文选项。
- 首轮和复测均随机题序/选项位置，且错误词只复测一次。
- 正确与错误反馈均以学习引导为目的，不出现分数、排名或考试评价。
- Recognition 结果只进入 `lesson_result.vocabulary_result`，不修改 `lesson.json`、任务完成度或既有 JSON 结构。
