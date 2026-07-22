# Roleplay 状态机规范

## 一、目的与边界

本规范定义 Roleplay 运行阶段、AI 分析结果、Task State Machine 输入输出、任务尝试计数和异常处理。

Roleplay 使用两类不同状态：

1. 课程任务状态：来自 `lesson.json → content.roleplay.states`，例如 `state_001`、`state_002`、`state_003`。
2. 运行阶段状态：描述页面与引擎当前正在等待、分析、推进或中断，例如 `waiting_user`、`analyzing`。

运行阶段状态不写入 `lesson.json`，也不改变既有 JSON 结构。AI Service 只能提供语义和语言分析，不能直接修改任务状态或生成 `lesson_result`。

## 二、运行阶段状态定义

### 1. start

Roleplay 模块刚进入，尚未发送当前课程状态的 AI 提示。

处理：

- 读取场景上下文、角色、任务列表和第一个课程状态。
- 初始化临时任务进度。
- 发送当前状态的自然对话提示。
- 转入 `waiting_user`。

### 2. waiting_user

系统已经给出提示，正在等待用户提交有效语音或文本。

处理：

- 接收录音或文本输入。
- 先检查输入和技术状态。
- 有效输入转入 `analyzing`。
- 空回答或技术异常继续停留在 `waiting_user`，不消耗任务尝试次数。

### 3. analyzing

AI Service 正在分析有效用户输入。

处理：

- 提取实体。
- 判断用户意图。
- 生成语言反馈。
- 返回分析结果给 Learning Engine。

AI Service 在此阶段不得输出 `task completed`、不得选择下一课程状态，也不得写入用户结果。

### 4. task_progress

Task State Machine 正在根据 AI 分析结果、当前活动任务和已有任务进度计算状态转移。

可能结果：

- 当前任务全部完成：进入下一课程状态。
- 部分完成：保存完成部分，只追问未完成任务。
- 无法推进：增加对应任务的有效尝试次数并重新引导。
- 达到三次：将当前未完成任务转入 `skipped` 处理。

处理完成后通常回到 `waiting_user`，或进入 `completed`。

### 5. completed

所有 Roleplay 核心任务均达到 `completed` 或 `skipped`，课程状态机已经结束。

处理：

- 生成 Roleplay 模块结果。
- 向 Learning Engine 提交任务、语言反馈和复习输入。
- 不在本模块中生成最终 `lesson_result`。

### 6. skipped

`skipped` 表示当前现实任务经过三次有效尝试后仍未完成，或用户按既定规则跳过当前任务。

它是当前任务的处理状态，不一定是整个 Roleplay 的终止状态。处理：

- 当前任务标记为 `skipped`。
- 加入重点复习输入。
- 记录尝试历史。
- 继续寻找下一个未完成任务或课程状态。
- 若所有任务均已有最终状态，则进入 `completed`；否则回到 `waiting_user`。

跳过本身不生成 grammar、wording 或 pronunciation 错误。

### 7. interrupted

用户主动退出，或技术异常持续导致当前流程无法继续。

处理：

- 保存当前课程 `state_id`。
- 保存已完成、已跳过和未验证任务。
- 保存已经确认的有效尝试与语言反馈。
- 未提交输入和未完成的 AI 请求不写入错误或尝试记录。
- 恢复时回到最近一次成功保存的课程状态，并进入 `waiting_user`。

## 三、基本状态转换

```text
start
  ↓ 发送当前场景提示
waiting_user
  ↓ 有效用户输入
analyzing
  ↓ AI 返回语义与语言分析
task_progress
  ├─ 任务完成 → 下一课程状态 → waiting_user
  ├─ 部分完成 → 只追问未完成任务 → waiting_user
  ├─ 无法推进且未达 3 次 → 简化提示 → waiting_user
  ├─ 第 3 次仍未完成 → skipped → 后续任务 / completed
  └─ 所有任务结束 → completed
```

任意运行阶段发生可恢复技术异常时，保持最近一次已确认状态；无法立即恢复时进入 `interrupted`。

## 四、多任务处理

### 1. 一个回答完成多个任务

Task State Machine 必须检查当前课程状态中的全部 `active_tasks`，不能在发现第一个任务完成后停止判断。

例如 `state_001` 同时包含：

- `task_001`：说明用餐人数。
- `task_002`：请求餐桌或座位。

用户回答：

> A table for one, please.

AI 可以提取人数 `1` 和请求餐桌意图。Task State Machine 应在同一次状态更新中将两个任务都标记为 `completed`，然后进入 `state_002`。

### 2. 部分完成

用户回答：

> One, please.

系统应：

- 将 `task_001` 标记为 `completed`。
- 保留人数实体，不要求重复。
- 保持 `task_002` 为待完成。
- 只追问座位需求，例如 `Would you like a table?`

部分完成不能清除已完成信息，也不能把未被明确询问的剩余任务直接计为一次失败。

### 3. 已完成任务不重复判断

后续用户回答只检查未完成任务。已完成任务不能因后续语言问题退回待完成状态。

## 五、三次有效尝试规则

### 1. 什么算有效尝试

满足以下条件才计为一次有效任务尝试：

- 用户主动提交了非空文本；或
- 用户提交语音，ASR 产生可用转写，且用户未否认转写内容；并且
- AI Service 成功完成语义分析；并且
- 当前回答与某个已明确询问的活动任务相关，但未能完成该任务或语义仍无法理解。

有效回答完成任务时记录成功尝试，但不增加“失败尝试次数”。尝试上限针对同一个未完成现实任务分别计算。

### 2. 什么不消耗次数

以下不消耗任务尝试次数：

- 空文本、纯空格或未检测到语音。
- ASR 失败、低置信度且未获得用户确认。
- 用户确认 ASR 转写与原话不符。
- 录音失败、麦克风异常、网络失败或 AI 服务异常。
- 页面刷新、应用退出或未提交草稿。
- 一个回答部分完成多个任务时，尚未被明确追问的剩余任务。

### 3. 三次处理

- 第 1 次无法推进：正常追问或改述当前问题。
- 第 2 次无法推进：降低语言难度，提供更明确的选择或上下文。
- 第 3 次仍无法推进：允许跳过，将任务标记为 `skipped`、加入复习，并继续后续任务。

## 六、AI Service 结果格式

AI Service 返回分析对象，不返回任务状态。最低格式为：

```json
{
  "extracted_entities": {
    "people": 1
  },
  "understood_intent": [
    "provide_people_number",
    "request_table"
  ],
  "language_feedback": [
    {
      "type": "wording",
      "severity": "minor",
      "suggestion": "A table for one, please."
    }
  ]
}
```

### extracted_entities

保存当前表达中可供任务判断使用的结构化信息，例如人数、座位请求或用户回应意图。不存在的实体不应猜测或补全。

### understood_intent

保存 AI 理解到的用户意图。它描述用户表达的含义，但不等于任务完成结果。

### language_feedback

保存 grammar、wording、pronunciation 或自然表达反馈。轻微反馈不能改变已完成任务。技术异常不能放入该数组。

AI 返回对象禁止包含或直接执行：

- `task_status` 修改。
- `next_state` 决定。
- `lesson_status`。
- `lesson_result`。

## 七、Task State Machine 输入与输出

### 1. 输入

Task State Machine 接收：

```text
当前课程 state_id
+ 当前 active_tasks
+ 已完成/待完成/跳过任务
+ 每个任务的有效尝试次数
+ AI extracted_entities
+ AI understood_intent
```

`language_feedback` 由 Learning Engine 独立保存，不用于把轻微语言问题改判为任务失败。

### 2. 输出

状态机输出任务判断，不直接生成 `lesson_result`。模块接口结果至少包括：

```json
{
  "decision": "task_completed",
  "task_updates": [
    {
      "task_id": "task_001",
      "status": "completed"
    },
    {
      "task_id": "task_002",
      "status": "completed"
    }
  ],
  "next_state_id": "state_002",
  "retry_instruction": null
}
```

`decision` 只允许使用现有课程规则中的：

- `task_completed`
- `partially_completed`
- `cannot_progress`

`next_state_id` 由状态机根据任务更新计算，不由 AI Service 指定。无法推进时，`retry_instruction` 只描述重新引导级别，不提供完整标准答案。

## 八、异常处理

### 1. ASR 失败

定义：没有转写、置信度不可用，或用户确认转写错误。

处理：

- 保持 `waiting_user`。
- 允许重新录音或切换文本输入。
- 不调用任务判断，或丢弃本次未确认分析。
- 不增加尝试，不生成 pronunciation、grammar、wording 或 task 错误。

### 2. 网络失败

定义：上传、AI Service 或结果返回过程中发生网络异常。

处理：

- 保留最近一次成功保存的任务状态。
- 本次请求不计入尝试历史。
- 恢复后重试当前步骤；持续无法恢复时进入 `interrupted`。
- 不生成语言错误或任务错误。

### 3. 空回答

定义：空文本、纯空格、无有效语音或用户未提交。

处理：

- 使用中性提示邀请用户回答。
- 保持 `waiting_user`。
- 不消耗尝试次数，不生成错误。

### 4. 无法理解

定义：输入有效、ASR 转写可用且 AI 分析成功，但语义无法满足或推进当前任务。

处理：

- Task State Machine 输出 `cannot_progress`。
- 对被明确询问且未完成的任务增加一次有效失败尝试。
- 按第 1、2、3 次规则重新引导或跳过。
- 只有语言本身影响理解时才可生成对应 `major` 语言错误；若只是答非所问，可仅记录任务无法推进，不强制生成语法或发音错误。

## 九、Restaurant Lesson 1 状态映射

| 课程状态 | 活动任务 | 完成条件 | 下一课程状态 |
|---|---|---|---|
| `state_001` | `task_001`、`task_002` | 人数和座位需求均完成或已有最终状态 | `state_002` |
| `state_002` | `task_003` | 对“请坐”作出符合上下文的回应，或任务被跳过 | `state_003` |
| `state_003` | `task_004` | 对接收菜单作出符合上下文的回应，或任务被跳过 | `completed` |

状态转换只依据未完成任务。主动打招呼、使用 `please` 和表达感谢属于语言表现，不是独立强制任务。

## 十、验收要点

- 课程任务状态与运行阶段状态清楚分离。
- 用户输入必须经过 AI 分析，再由 Task State Machine 判断任务。
- AI 只返回实体、意图和语言反馈，不能修改任务状态或指定下一状态。
- 一个回答可以完成多个活动任务。
- 部分完成后只追问剩余任务，且不重复已完成信息。
- 每个任务最多 3 次有效失败尝试；技术异常、空回答和未确认 ASR 不消耗次数。
- 第三次仍无法完成时跳过当前任务并继续流程。
- ASR、网络和空回答不生成语言错误。
- Roleplay 状态机不生成最终 `lesson_result`，也不修改已有 JSON 结构。

