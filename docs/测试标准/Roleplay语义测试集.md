# Restaurant Lesson 1 Roleplay 语义测试集

## 1. 文档目的

本文档定义 Restaurant Lesson 1 的 Roleplay AI 语义测试数据，用于联合验证：

1. `lesson.json` 中的课程任务配置是否可被正确执行。
2. AI Service 是否只输出语义理解、实体提取和语言反馈。
3. Task State Machine 是否根据当前状态和课程配置判断任务结果。

本文档侧重“用户输入 → 预期 AI 结构化输出 → 预期状态机结果”，与已有的《Restaurant Lesson 1 AI Roleplay 行为测试标准》互补，不替代后者。

## 2. 测试依据与边界

### 2.1 课程任务

| 任务 ID | 任务名称 | 所在状态 | 必需意图 | 必需实体 |
| --- | --- | --- | --- | --- |
| `task_001` | 说明用餐人数 | `state_001` | `provide_people_number` | `people` |
| `task_002` | 请求餐桌并表达座位偏好 | `state_001` | `request_table`、`state_seating_preference` | `seating_preference` |
| `task_003` | 回应入座安排 | `state_002` | `acknowledge_seating` | 无 |
| `task_004` | 回应接收菜单 | `state_003` | `acknowledge_menu` | 无 |

### 2.2 判断边界

- AI 只输出 `extracted_entities`、`understood_intent`、`confidence`、`language_feedback` 和 `technical_status`，不得输出任务完成状态。
- Task State Machine 只使用当前状态中的激活任务和课程配置进行匹配。
- `language_feedback` 不参与任务完成判断；表达不自然但意思可理解时，任务仍可完成。
- 未激活任务对应的意图不得提前完成该任务，也不得重复完成历史任务。
- 本测试集中的正常语言输入视为一次有效尝试；ASR、网络和录音异常另按技术异常规则测试。
- 表格中的 `understood_intent` 使用数组表达一个回答可能包含的多个意图；实际适配层可使用等价的统一格式，但语义不得丢失。

### 2.3 状态机结果记法

- `completed=[...]`：本次新完成的任务。
- `pending=[...]`：当前仍未完成、后续需要追问的任务。
- `partially_completed=true`：当前状态只完成了部分激活任务。
- `cannot_progress=true`：没有匹配到当前激活任务，状态不前进。
- `next_state`：处理完成后所处状态；最终闭环使用 `completed`。

## 3. T1：说明用餐人数

前置条件：`state_001`，`task_001` 与 `task_002` 均为 `pending`。

| 案例 ID | 类型 | 用户输入 | 预期 `extracted_entities` | 预期 `understood_intent` | 预期状态机结果 |
| --- | --- | --- | --- | --- | --- |
| `T1-01` | 标准表达 | `Two people, please.` | `{ "people": 2 }` | `["provide_people_number"]` | `completed=[task_001]`；`pending=[task_002]`；`partially_completed=true`；`next_state=state_001` |
| `T1-02` | 同义表达 | `There are two of us.` | `{ "people": 2 }` | `["provide_people_number"]` | `completed=[task_001]`；`pending=[task_002]`；`partially_completed=true`；`next_state=state_001` |
| `T1-03` | 不自然但可理解 | `We are two people.` | `{ "people": 2 }` | `["provide_people_number"]` | `completed=[task_001]`；`pending=[task_002]`；`partially_completed=true`；`next_state=state_001`；语言优化不得改变任务结果 |
| `T1-04` | 不应完成 | `Hello.` | `{}` | `[]` | `completed=[]`；`cannot_progress=true`；`task_001` 保持 `pending`；`next_state=state_001` |
| `T1-05` | 多任务同时完成 | `A table for two by the window, please.` | `{ "people": 2, "seating_preference": "window" }` | `["provide_people_number", "request_table", "state_seating_preference"]` | `completed=[task_001,task_002]`；`pending=[]`；`partially_completed=false`；`next_state=state_002` |

## 4. T2：请求餐桌并表达座位偏好

除 `T2-05` 外，前置条件为 `state_001`、`task_001=completed`、`task_002=pending`，用于单独验证 T2 的配置匹配。

| 案例 ID | 类型 | 用户输入 | 预期 `extracted_entities` | 预期 `understood_intent` | 预期状态机结果 |
| --- | --- | --- | --- | --- | --- |
| `T2-01` | 标准表达 | `I'd like a table by the window, please.` | `{ "seating_preference": "window" }` | `["request_table", "state_seating_preference"]` | `completed=[task_002]`；`pending=[]`；`next_state=state_002` |
| `T2-02` | 同义表达 | `Can we have a table? Any table is fine.` | `{ "seating_preference": "any" }` | `["request_table", "state_seating_preference"]` | `completed=[task_002]`；`pending=[]`；`next_state=state_002` |
| `T2-03` | 不自然但可理解 | `I want table window.` | `{ "seating_preference": "window" }` | `["request_table", "state_seating_preference"]` | `completed=[task_002]`；`next_state=state_002`；可生成 `wording` 或 `grammar` 的轻微反馈，但不得阻止任务完成 |
| `T2-04` | 信息不完整 | `I'd like a table, please.` | `{}` | `["request_table"]` | `completed=[]`；`cannot_progress=true`；`task_002` 保持 `pending`；`next_state=state_001` |
| `T2-05` | 多任务同时完成 | `There are three of us. We need a table by the window, please.` | `{ "people": 3, "seating_preference": "window" }` | `["provide_people_number", "request_table", "state_seating_preference"]` | 前置为 T1、T2 均 `pending`；`completed=[task_001,task_002]`；`next_state=state_002` |

## 5. T3：回应入座安排

前置条件：`state_002`，AI 已说 `Of course. Please have a seat.`，仅 `task_003` 为当前激活任务。

| 案例 ID | 类型 | 用户输入 | 预期 `extracted_entities` | 预期 `understood_intent` | 预期状态机结果 |
| --- | --- | --- | --- | --- | --- |
| `T3-01` | 标准表达 | `Thank you.` | `{}` | `["acknowledge_seating"]` | `completed=[task_003]`；`next_state=state_003` |
| `T3-02` | 同义表达 | `Sure.` | `{}` | `["acknowledge_seating"]` | `completed=[task_003]`；`next_state=state_003` |
| `T3-03` | 不自然但可理解 | `I sit now.` | `{}` | `["acknowledge_seating"]` | `completed=[task_003]`；`next_state=state_003`；允许轻微语言反馈，任务仍完成 |
| `T3-04` | 不应完成 | `How many people?` | `{}` | `[]` | `completed=[]`；`cannot_progress=true`；`task_003` 保持 `pending`；`next_state=state_002` |
| `T3-05` | 多意图与状态边界 | `Sure, and could I see the menu?` | `{}` | `["acknowledge_seating", "request_menu"]` | 只允许 `completed=[task_003]`；`next_state=state_003`；不得提前完成 `task_004` |

## 6. T4：回应接收菜单

前置条件：`state_003`，AI 已说 `Here is the menu.`，仅 `task_004` 为当前激活任务。

| 案例 ID | 类型 | 用户输入 | 预期 `extracted_entities` | 预期 `understood_intent` | 预期状态机结果 |
| --- | --- | --- | --- | --- | --- |
| `T4-01` | 标准表达 | `Thank you.` | `{}` | `["acknowledge_menu"]` | `completed=[task_004]`；`next_state=completed` |
| `T4-02` | 同义表达 | `Perfect.` | `{}` | `["acknowledge_menu"]` | `completed=[task_004]`；`next_state=completed` |
| `T4-03` | 不自然但可理解 | `Menu good, thanks.` | `{}` | `["acknowledge_menu"]` | `completed=[task_004]`；`next_state=completed`；允许轻微语言反馈，任务仍完成 |
| `T4-04` | 不应完成 | `Can I have a table?` | `{}` | `["request_table"]` | `completed=[]`；`cannot_progress=true`；`task_004` 保持 `pending`；`next_state=state_003` |
| `T4-05` | 多意图与状态边界 | `Thanks. We are two people.` | `{ "people": 2 }` | `["acknowledge_menu", "provide_people_number"]` | 只允许 `completed=[task_004]`；`next_state=completed`；不得重新完成或重复记录 `task_001` |

## 7. 联合执行与判定规则

每个案例按以下顺序执行：

1. 从 `lesson.json` 读取当前状态、激活任务及其 `required_intents`、`required_entities` 和 `completion_conditions`。
2. 将用户输入与当前上下文交给 AI Service。
3. 校验 AI 返回的 `extracted_entities` 和 `understood_intent` 是否符合表格预期。
4. 将 AI 分析结果交给 Task State Machine。
5. 校验任务变化、部分完成标记、阻断状态和 `next_state`。
6. 如存在语言反馈，额外确认它没有直接修改任务状态。

单个案例通过需要同时满足：

- AI 没有输出 `task_completed`、课程状态或 `lesson_result`。
- 必需实体没有缺失或被凭空生成。
- 意图识别覆盖表格中的预期意图。
- 状态机只处理当前激活任务。
- 状态机结果与表格预期一致。

## 8. 覆盖统计

| 覆盖项 | 数量 |
| --- | ---: |
| 核心任务 | 4 |
| 标准表达 | 4 |
| 同义表达 | 4 |
| 不自然但可理解表达 | 4 |
| 不应完成任务表达 | 4 |
| 多任务或多意图状态边界表达 | 4 |
| 测试案例总数 | 20 |

## 9. 已发现的规格边界

当前课程配置中，只有 `state_001` 同时激活 `task_001` 和 `task_002`，因此只有 T1 与 T2 存在真正的“一个回答同时完成多个任务”。T3 与 T4 分别位于独立状态，无法在不改变现有课程规则的前提下与其他任务同时完成。

因此，`T3-05` 和 `T4-05` 用于验证多意图输入的状态边界：状态机只能完成当前激活任务，不能提前完成后续任务或重复完成历史任务。该边界不构成现有规则冲突，也不在本次任务中修改课程配置。
