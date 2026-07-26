# Roleplay 模块设计

## 一、学习目标

Roleplay（AI 场景对话）用于让用户在真实生活场景中使用自然语言完成现实交流任务。

Restaurant Lesson 1 中，用户扮演顾客，AI 扮演餐厅服务员。用户需要完成：

1. 说明用餐人数。
2. 请求餐桌，并按本次情境表达座位偏好。
3. 听懂入座安排并作出合理回应。
4. 接过菜单并作出合理回应。

Roleplay 不是自由聊天，也不是要求用户复述唯一标准句子的口语考试。它以现实任务是否完成为核心，同时独立记录语言表达反馈。

## 二、与 Recognition、Spelling 的区别

| 模块 | 主要能力 | 用户输入 | 判断方式 | 主要结果 |
|---|---|---|---|---|
| Recognition | 听到英文后识别目标词 | 四选一 | 确定性答案比较 | 词汇识别结果 |
| Spelling | 在真实句子中主动拼写目标词 | 键盘输入单词 | 确定性拼写比较 | 拼写结果 |
| Roleplay | 用自然表达完成现实交流任务 | 语音或文本表达 | AI 语义分析 + Task State Machine | 任务状态与语言反馈 |

Recognition 和 Spelling 验证词汇能力；Roleplay 验证用户能否把所学内容用于真实交流。Roleplay 的任务完成度与语言准确度必须分开保存。

## 三、用户流程

```text
Spelling 完成
  ↓
进入真实餐厅场景任务
  ↓
AI 服务员发起自然对话
  ↓
用户使用语音或文本回应
  ↓
AI Service 分析语义与语言表现
  ↓
Task State Machine 判断任务状态
  ↓
继续追问 / 进入下一状态 / 跳过当前任务
  ↓
完成现实交流任务闭环
  ↓
生成 Roleplay 模块结果
```

技术状态名称不展示给用户。用户看到的是自然的餐厅对话、必要的学习反馈和下一步引导。

## 四、AI 职责边界

### 1. AI 负责

- 识别用户表达的语义和意图。
- 提取完成任务需要的信息，例如用餐人数、请求餐桌的意图和座位偏好。
- 分析发音、语法、用词和表达自然度。
- 提供不打断现实交流的语言反馈。
- 当表达无法理解时，建议更简单、更明确的自然追问方式。

### 2. AI 不负责

- 直接把现实任务标记为 `completed`、`skipped` 或 `failed`。
- 直接决定 Roleplay 或整节课是否完成。
- 修改 Task State Machine 的既定规则。
- 直接写入或修改 `lesson_result`。
- 使用唯一固定答案匹配替代语义理解。
- 因轻微语法或用词问题否定已经完成的现实任务。

AI Service 只返回语义分析、实体和语言反馈；任务结果由 Task State Machine 根据课程配置和当前状态确定。

## 五、Task State Machine 规则

### 1. 配置来源

Restaurant Lesson 1 从 `lesson.json → content.roleplay` 读取：

- `roleplay_id`
- `mode: task_state_machine`
- `context`
- `roles`
- `tasks`
- `task_rules.response_hint_zh`：按当前未完成任务显示中文意图提示，只说明大概需要表达什么，不提供唯一标准答案。
- `states`
- `evaluation`
- `retry_policy`

状态机不得由页面或 AI 临时改写。

### 1.1 真实场景增强字段

第一、第二期新增字段遵守《真实生活场景课程设计规范》：

- `hint_policy`：根据该课程已完成次数确定 `full` 或 `reduced` 提示，并写入 attempt。
- `communication_strategies`：支持请求重复和请求放慢；触发后不增加任务尝试次数。
- `scenario_variables`：新 attempt 随机选择并持久化；页面显示本次情境，AI 请求携带相同变量。

刷新或中断恢复不得重新抽取变量或改变提示等级。

### 2. 正确完成

当 AI Service 返回的语义和实体满足当前活动任务时，Task State Machine 标记对应任务完成并转移状态。

一个回答可以同时完成多个任务。例如：

> A table for one by the window, please.

该回答同时包含人数、请求餐桌意图和窗边偏好，可以完成 `task_001` 与 `task_002`。

### 3. 可接受表达

系统不要求唯一句子。只要用户表达：

- 语义正确。
- 符合当前上下文。
- 能够推动交流继续。

即可视为完成当前任务。

例如回答 `How many people?` 时，以下表达均可接受：

- `One, please.`
- `Just one.`
- `A table for one by the window, please.`
- `There are two of us.`

如果回答只完成部分任务，例如 `One, please.` 只说明人数，则结果为 `partially_completed`。系统保留已经完成的信息，只追问尚未完成的座位请求，不要求用户重复人数。

### 4. 无法理解

以下有效用户输入可以产生 `cannot_progress`：

- 答非所问。
- 没有提供当前任务所需信息。
- 严重语言问题导致语义无法理解。
- 用户确认转写文本正确，但表达仍无法理解。

第一次无法推进时，AI 正常改述或追问；第二次降低语言难度并提供更明确的上下文，例如把 `How many people?` 简化为 `One person or two people?`。系统不立即给出完整标准答案。

### 5. 三次尝试

同一个现实任务最多尝试 3 次：

1. 第一次未完成：自然追问或重新表达问题。
2. 第二次未完成：降低难度，提供更明确的选择或上下文。
3. 第三次仍未完成：允许跳过当前任务。

“3 次”指同一个现实任务的有效尝试次数，不是整节课的总失败次数。`partially_completed` 时，已完成部分不会被清除，也不会要求重复。

### 6. 跳过

第三次仍无法完成时：

- 当前任务标记为 `skipped`。
- 任务加入重点复习输入。
- Roleplay 继续后面的任务，不直接终止整节课。
- 模块结果标记为未完整完成。

主动跳过同样不能生成语法、用词或发音错误；任务状态与语言错误始终分开。

## 六、Restaurant Lesson 1 状态

### state_001：人数与座位需求

AI：

> Hello, welcome to our restaurant. How many people?

活动任务：`task_001`、`task_002`。

- 同时表达人数、餐桌请求和座位偏好：两个任务完成。
- 只表达人数：`task_001` 完成，`task_002` 保持待完成，只追问餐桌与座位偏好。
- 只请求餐桌但没有表达本次情境的座位偏好：`task_002` 保持待完成，AI 继续追问 `Window or any seat?`。
- 只说 `Hello.`：不是语言错误，但没有完成当前核心任务；AI 自然回应后再次询问人数。

### state_002：入座回应

AI：

> Of course. Please have a seat.

活动任务：`task_003`。`Thank you.`、`Thanks.`、`Okay, thank you.`、`Sure.`、`All right.` 等符合上下文、表示听懂安排的回应均可完成任务。

### state_003：接收菜单

AI：

> Here is the menu.

活动任务：`task_004`。`Thank you.`、`Thanks.`、`Great, thank you.`、`Okay.`、`Perfect.` 等能够自然继续交流的回应均可完成任务。

## 七、错误分类

Roleplay 错误对象遵守既有《错误反馈数据规范》和《错误生成规则规范》。

### 1. grammar

- 不影响理解：`minor`，任务仍可完成，通常不进入重点复习。
- 影响理解：`major`，需要重新表达；若持续导致任务无法推进，可以进入复习。

### 2. wording

表达可以理解但不够自然时使用 `wording`。例如 `One table for me.` 可以完成请求座位任务，同时提供更自然表达：

> A table for one, please.

该问题通常为 `minor`、`needs_review: false`，不能把任务改判为失败。

### 3. pronunciation

- 有口音但仍能理解：可记录 `minor` 优化，`needs_review: false`。
- 发音导致目标词无法理解：`major`，需要重新表达，`needs_review: true`。
- ASR、录音或网络异常不能记录为发音错误。

### 4. task

`task` 错误只描述用户无法完成某个现实任务，必须通过 `target_id` 关联对应 `task_id`。它不能替代任务状态；任务最终状态仍由 Task State Machine 输出。

第三次有效尝试后仍未完成时，可以生成 `task`、`major`、`needs_review: true` 的错误记录，同时任务状态为 `skipped`。

## 八、技术异常规则

### 1. ASR 错误

ASR 未识别、识别置信度不足或用户确认转写文本不正确时：

- 不生成 pronunciation、grammar、wording 或 task 错误。
- 不消耗现实任务尝试次数。
- 保留当前任务状态并允许重新录音或改用文本输入。

### 2. 网络或录音异常

网络中断、录音失败、麦克风异常或 AI 服务不可用时：

- 保存最近一次成功状态。
- 不生成语言错误或任务错误。
- 不改变已完成任务。
- 恢复后继续当前任务。

### 3. 沉默

未检测到有效语音或用户未提交文本时：

- 不生成语言错误。
- 不消耗有效任务尝试次数。
- 使用中性提示邀请用户重新回答。

只有获得有效且可分析的用户输入后，才进入语义判断和尝试计数。

## 九、数据输入与输出

### 1. 总体数据流

```text
lesson.json
  ↓
Roleplay Engine
  ├─ AI Service：语义、实体、语言反馈
  └─ Task State Machine：任务判断与状态转移
  ↓
Roleplay 模块结果
  ↓
roleplay_result / task_results / language_result 的后续汇总输入
```

### 2. 输入

Roleplay Engine 读取：

- `content.roleplay.context` 与 `roles`。
- `content.roleplay.tasks` 与 `states`。
- `content.roleplay.evaluation`。
- `content.roleplay.retry_policy`。
- `task_objective.task_list` 与 `completion_rules`，用于 Learning Engine 后续汇总。

### 3. Roleplay 模块输出

模块结果至少提供与既有 `roleplay_result` 对应的数据：

```json
{
  "completed_states": ["state_001", "state_002", "state_003"],
  "skipped_tasks": [],
  "unverified_tasks": [],
  "attempt_history": []
}
```

- `completed_states`：完成的状态。
- `skipped_tasks`：三次后跳过的任务。
- `unverified_tasks`：因中断或无法验证而未确定的任务。
- `attempt_history`：只保存任务尝试与状态转移相关信息，不保存固定聊天全文。

任务级结果和语言反馈同时作为 Learning Engine 的独立输入：

- 现实任务状态进入 `task_results`。
- 语法、用词、发音和自然表达反馈进入 `language_result` 与统一错误记录。

AI Service 不直接生成最终 `lesson_result`；Learning Engine 根据状态机输出和既有完成规则进行汇总。

## 十、完成与验收规则

Roleplay 正常完成条件：所有配置任务均达到 `completed` 或 `skipped`，并结束当前场景状态机。`unverified` 只用于中断或技术原因导致暂时无法验证的任务；存在 `unverified` 时保存模块进度，但不判定 Roleplay 正常完成。

验收必须确认：

- Spelling 完成后进入 Roleplay。
- 支持多种语义正确表达和一个回答完成多个任务。
- 部分完成时只追问未完成部分。
- 每个现实任务最多 3 次有效尝试。
- 第三次仍无法完成时跳过并继续后续任务。
- 任务完成度与语言准确度分开。
- ASR、网络、录音和沉默不生成语言错误。
- AI 不直接修改任务状态或 `lesson_result`。
- 不使用综合分数、排名、考试模式或固定答案匹配。
- 不修改既有 JSON 结构。
