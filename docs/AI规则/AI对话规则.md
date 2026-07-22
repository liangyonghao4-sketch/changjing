# AI 对话规则

## 角色

- AI 角色：餐厅服务员。
- 用户角色：顾客。

## 第 1 课三轮流程

1. AI：`Hello. Welcome to our restaurant. How many people?` 用户说明人数并请求座位。
2. AI：`Of course. Please have a seat.` 用户：`Thank you.`
3. AI：`Here is the menu.` 用户：`Thank you.`

AI 应围绕当前任务推进交流，不以固定句子匹配作为通过条件。

## 已确认规则：餐厅 Lesson 1 AI 场景任务状态机

AI 场景对话不是自由聊天，也不是固定剧本。目标是让用户用自然语言完成现实交流任务。后台采用“任务清单 → 当前任务状态 → 用户回答语义判断 → 状态转移 → 课程完成结果”的最小任务状态机；技术状态名称不展示给用户。

### 核心任务

- T1：说明用餐人数
- T2：请求餐桌或座位
- T3：听懂服务员的入座安排并作出合理回应
- T4：接过菜单并作出合理回应

流程为：进入餐厅 → 说明人数 → 请求餐桌或座位 → 回应“请坐” → 回应接收菜单。

主动打招呼、使用 `please`、表达感谢属于礼貌和语言表现，不是独立强制任务，只影响语言反馈和学习总结。

### 状态规则

1. 状态 1：AI 说 `Hello. Welcome to our restaurant. How many people?`。回答包含人数和座位意图时同时完成 T1、T2；只包含人数时完成 T1，AI 追问 `Would you like a table?`；只说 `Hello.` 时自然回应后再次询问人数。
2. 状态 2：AI 说 `Of course. Please have a seat.`。`Thank you.`、`Thanks.`、`Okay, thank you.`、`Sure.`、`All right.` 等符合上下文的回应均可完成 T3。
3. 状态 3：AI 说 `Here is the menu.`。`Thank you.`、`Thanks.`、`Great, thank you.`、`Okay.`、`Perfect.` 等自然回应均可完成 T4，随后结束现实任务闭环。

### 回答判断

- `task_completed`：完成当前任务，标记 completed 并进入下一任务。
- `partially_completed`：保存已完成部分，只追问未完成部分，不要求重复已完成信息。
- `cannot_progress`：答非所问、无有效信息、严重错误导致无法理解，或语音识别文本确认正确但语义仍无法理解。AI 应用更简单的问题重新引导，例如将 `How many people?` 简化为 `One person or two people?`，不立即告知完整标准答案。

### 尝试与跳过

同一个现实任务最多尝试 3 次：第一次正常追问或改述，第二次降低难度并提供更明确选择或上下文，第三次仍未完成则允许跳过，标记为 `skipped`、加入重点复习、将课程标记为“未完全完成”，并继续后续任务。该 3 次限制只针对单个现实任务，不是整节课的总次数。
