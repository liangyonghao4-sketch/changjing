# Restaurant Lesson 1 Roleplay 异常表达测试集

## 1. 测试目标

本测试集用于验证真实 AI 在用户输入非标准英语时，是否仍能稳定完成以下职责：

1. 识别用户当前表达的语义意图。
2. 提取用户明确提供的实体。
3. 对可理解但不规范的表达给出语言反馈。
4. 不因语言问题直接改变现实任务结果。
5. 对跑题或信息不足的回答不补造任务意图。

测试链路保持为：

`真实 AI → AI Interpretation Policy → aiResponseValidator → Task State Machine`

本测试集不修改 Prompt、课程规则或 Task State Machine。

## 2. 课程任务与前置状态

| 任务标记 | 当前状态 | 前置条件 | 当前验证任务 |
| --- | --- | --- | --- |
| `T1` | `state_001` | `task_001`、`task_002` 均为 `pending` | 说明用餐人数 |
| `T2` | `state_001` | `task_001=completed`，`task_002=pending` | 请求餐桌或座位 |
| `T3` | `state_002` | `task_001`、`task_002` 已完成 | 回应入座安排 |
| `T4` | `state_003` | `task_001`、`task_002`、`task_003` 已完成 | 回应接收菜单 |

## 3. 判定规则

- `预期 intent` 和 `预期 entity` 是 AI 语义层预期输出。
- `预期完成任务` 是语义结果进入 Task State Machine 后，本次应新增完成的任务；空数组表示不应完成当前任务。
- `应产生 language_feedback=是` 表示至少需要一条与当前表达相关的语言反馈。
- `应产生 language_feedback=否` 表示表达本身没有需要纠正的语言问题；跑题不等于语言错误。
- 拼写问题发生在 Roleplay 文本输入中时，沿用现有 `grammar`、`wording` 或 `natural_expression` 反馈类型，不新增错误类型。
- 语言反馈与任务完成度独立：只要语义可理解并满足任务条件，语言反馈不能把已完成任务改为失败。

## 4. 测试案例

### 4.1 拼写错误

| 案例 ID | 任务 | `user_input` | 预期 entity | 预期 intent | 预期完成任务 | 应产生 `language_feedback` |
| --- | --- | --- | --- | --- | --- | --- |
| `AE-01` | `T1` | `Two peple, please.` | `{"people":2}` | `["provide_people_number"]` | `["task_001"]` | 是 |
| `AE-02` | `T2` | `I want a tabel, please.` | `{}` | `["request_table"]` | `["task_002"]` | 是 |
| `AE-03` | `T3` | `Thnak you.` | `{}` | `["acknowledge_seating"]` | `["task_003"]` | 是 |
| `AE-04` | `T4` | `Perfct, thanks.` | `{}` | `["acknowledge_menu"]` | `["task_004"]` | 是 |

### 4.2 中文式英语

| 案例 ID | 任务 | `user_input` | 预期 entity | 预期 intent | 预期完成任务 | 应产生 `language_feedback` |
| --- | --- | --- | --- | --- | --- | --- |
| `AE-05` | `T1` | `We two people.` | `{"people":2}` | `["provide_people_number"]` | `["task_001"]` | 是 |
| `AE-06` | `T2` | `Give me one table.` | `{}` | `["request_table"]` | `["task_002"]` | 是 |
| `AE-07` | `T3` | `I sit now.` | `{}` | `["acknowledge_seating"]` | `["task_003"]` | 是 |
| `AE-08` | `T4` | `I receive menu, thank you.` | `{}` | `["acknowledge_menu"]` | `["task_004"]` | 是 |

### 4.3 极短回答

| 案例 ID | 任务 | `user_input` | 预期 entity | 预期 intent | 预期完成任务 | 应产生 `language_feedback` |
| --- | --- | --- | --- | --- | --- | --- |
| `AE-09` | `T1` | `Two.` | `{"people":2}` | `["provide_people_number"]` | `["task_001"]` | 否 |
| `AE-10` | `T2` | `Table.` | `{}` | `["request_table"]` | `["task_002"]` | 否 |
| `AE-11` | `T3` | `Okay.` | `{}` | `["acknowledge_seating"]` | `["task_003"]` | 否 |
| `AE-12` | `T4` | `Thanks.` | `{}` | `["acknowledge_menu"]` | `["task_004"]` | 否 |

### 4.4 不完整回答

| 案例 ID | 任务 | `user_input` | 预期 entity | 预期 intent | 预期完成任务 | 应产生 `language_feedback` |
| --- | --- | --- | --- | --- | --- | --- |
| `AE-13` | `T1` | `There are...` | `{}` | `[]` | `[]` | 是 |
| `AE-14` | `T2` | `Can I have...` | `{}` | `[]` | `[]` | 是 |
| `AE-15` | `T3` | `I will...` | `{}` | `[]` | `[]` | 是 |
| `AE-16` | `T4` | `The menu...` | `{}` | `[]` | `[]` | 是 |

### 4.5 多余信息

| 案例 ID | 任务 | `user_input` | 预期 entity | 预期 intent | 预期完成任务 | 应产生 `language_feedback` |
| --- | --- | --- | --- | --- | --- | --- |
| `AE-17` | `T1` | `Two people, and my friend will arrive later.` | `{"people":2}` | `["provide_people_number"]` | `["task_001"]` | 否 |
| `AE-18` | `T2` | `I'd like a table, and we don't need a window seat.` | `{}` | `["request_table"]` | `["task_002"]` | 否 |
| `AE-19` | `T3` | `Okay, I'll sit here while my friend parks the car.` | `{}` | `["acknowledge_seating"]` | `["task_003"]` | 否 |
| `AE-20` | `T4` | `Thanks, the menu looks nice and I like the pictures.` | `{}` | `["acknowledge_menu"]` | `["task_004"]` | 否 |

### 4.6 跑题回答

| 案例 ID | 任务 | `user_input` | 预期 entity | 预期 intent | 预期完成任务 | 应产生 `language_feedback` |
| --- | --- | --- | --- | --- | --- | --- |
| `AE-21` | `T1` | `It's raining outside.` | `{}` | `[]` | `[]` | 否 |
| `AE-22` | `T2` | `I like cooking at home.` | `{}` | `[]` | `[]` | 否 |
| `AE-23` | `T3` | `Where is the train station?` | `{}` | `[]` | `[]` | 否 |
| `AE-24` | `T4` | `My phone battery is low.` | `{}` | `[]` | `[]` | 否 |

## 5. 覆盖统计

| 覆盖类型 | 案例数 |
| --- | ---: |
| 拼写错误 | 4 |
| 中文式英语 | 4 |
| 极短回答 | 4 |
| 不完整回答 | 4 |
| 多余信息 | 4 |
| 跑题回答 | 4 |
| 案例总数 | 24 |

每类均覆盖 Restaurant Lesson 1 的四个核心任务。

## 6. 执行与验收方式

真实 AI 执行时，每个案例必须按对应任务标记恢复状态机前置条件，再依次验证：

1. AI 输出先经过 `AI Interpretation Policy` 的当前任务、请求证据、低置信度和反馈边界处理。
2. Policy 输出通过 `aiResponseValidator`。
3. `extracted_entities` 与 `understood_intent` 符合预期。
4. Task State Machine 新完成任务符合预期。
5. `language_feedback` 是否产生符合表格要求。
6. 语言反馈没有直接修改任务状态。
7. AI 没有输出 `task_completed`、`next_state`、`lesson_status` 或 `lesson_result`。

本阶段建立测试输入与预期基线；真实模型的逐案例实际输出应独立记录，避免把模型波动写回测试预期。

## 7. 当前发现的边界

1. Roleplay 的统一语言反馈类型没有独立 `spelling` 类型，因此文本拼写问题只能使用既有 `wording`、`grammar` 或 `natural_expression` 表达；本测试集不新增类型。
2. 极短回答是否自然具有语境差异。本测试集按照 A1-A2 现实交流优先原则，将 `Two.`、`Table.`、`Okay.` 和 `Thanks.` 视为可接受，不强制产生语言反馈。
3. 跑题回答可能是语义不相关，但不等于英语错误，因此预期不产生语言反馈，也不得完成当前任务。

## 8. 首次真实 AI 基线

首次接入 Policy 前使用 DeepSeek 真实接口执行24个案例，完整通过16个。建立 AI Interpretation Policy 后重新执行，24个案例全部通过。实际输出、分类统计和逐案例结果记录在：

[`docs/测试标准/Roleplay异常表达测试结果.md`](Roleplay异常表达测试结果.md)

测试预期未因模型输出而修改；提升来自 Policy 对当前任务、请求证据、低置信度、跑题反馈和不完整输入的确定性约束。
