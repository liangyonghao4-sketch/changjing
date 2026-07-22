# lesson_result 整合规范

## 一、目的与核心边界

本规范定义 Recognition、Spelling、Roleplay 和语言反馈如何整合为既有 `lesson_result`。

核心原则：

1. `lesson.json` 只保存课程配置，不保存用户输入、成绩、错误、进度或结果。
2. `lesson_result` 只保存某个用户在某次 Lesson 尝试中的实际学习结果。
3. 模块临时结果先由 Learning Engine 归一化，再写入 `lesson_result` 对应字段。
4. 现实任务完成度与语言准确度分开保存。
5. 不新增或修改 [`lesson-result-template.json`](../../data/schemas/lesson-result-template.json) 的最外层或模块结构。

## 二、整合时机与总体数据流

```text
Recognition 模块结果
  ├─→ vocabulary_result
  └─→ 错误对象 / review_items

Spelling 模块结果
  ├─→ spelling_result
  └─→ 错误对象 / review_items

Roleplay 状态机与模块结果
  ├─→ task_results
  ├─→ roleplay_result
  └─→ language_result / 错误对象 / review_items

上述结果
  ↓
Learning Engine 按 completion_rules 计算 lesson_status
  ↓
生成 recommended_action
  ↓
形成 lesson_result
```

模块完成时可以提交临时结果；只有课程完成或中断保存时，Learning Engine 才组装 `lesson_result`。页面和模块不能直接修改课程配置。

## 三、Recognition → vocabulary_result

Recognition 模块最终结果直接映射到：

`lesson_result.vocabulary_result`

| Recognition 模块字段 | vocabulary_result 字段 | 规则 |
|---|---|---|
| `total_words` | `total_words` | 目标词总数，Restaurant Lesson 1 为 10。 |
| `first_try_correct` | `first_try_correct` | 首轮答对数量。 |
| `retry_correct` | `retry_correct` | 错误词复测后答对数量。 |
| `wrong_words` | `wrong_words` | 复测后仍错误的 `vocab_id`。 |
| `needs_review` | `needs_review` | 需要进入重点复习的 `vocab_id`。 |

Recognition 的 `attempt_history`、当前题号、首轮/复测阶段和页面选择状态属于过程数据，不写入 `vocabulary_result`。

复测仍错的词同时生成统一错误对象：

- `type: vocabulary`
- `source: recognition`
- `target_id: vocab_id`
- `severity: minor`
- `needs_review: true`

该错误只影响词汇复习，不影响现实任务是否完成。

## 四、Spelling → spelling_result

Spelling 模块最终结果映射到：

`lesson_result.spelling_result`

| Spelling 模块字段 | spelling_result 字段 | 规则 |
|---|---|---|
| `total_items` | `total_items` | 对话句子填空总数，Restaurant Lesson 1 为 10。 |
| `first_try_correct` | `first_try_correct` | 第一次输入即正确的题数。 |
| `retry_correct` | `retry_correct` | 第 2 或第 3 次输入后正确的题数。 |
| `revealed_answers` | `revealed_answers` | 第三次仍错而展示答案的题数。 |
| `mistakes` | `mistakes` | 需要保留的第三次错误记录。 |

`mistakes` 每项至少保留既有字段，并允许保留当前模块已经产生的关联字段：

```json
{
  "vocab_id": "vocab_002",
  "answer": "entrance",
  "word": "entrance",
  "user_input": "enterance",
  "attempts": 3
}
```

这不会改变 `mistakes` 数组的既有职责或 JSON 层级。

Spelling 模块临时结果中的 `needs_review` 不新增为持久化 `spelling_result` 字段。它用于：

1. 为第三次仍错的题生成统一 `spelling` 错误对象。
2. 生成对应的 `review_items` 引用。

第二或第三次以内答对的题计入 `retry_correct`，不进入重点复习。

## 五、Roleplay → task_results 与 roleplay_result

Roleplay 同时产生两类不同结果：

- `task_results`：每个现实任务是否完成，是课程状态的主要依据。
- `roleplay_result`：状态机完成状态、跳过任务、未验证任务和尝试历史。

### 1. task_results 映射

Task State Machine 的每个任务映射为：

```json
{
  "task_id": "task_001",
  "name": "State the number of people",
  "status": "completed",
  "attempt_count": 1,
  "needs_review": false
}
```

字段来源：

| task_results 字段 | 来源与规则 |
|---|---|
| `task_id` | `content.roleplay.tasks` 与状态机任务 ID。 |
| `name` | `task_objective.task_list` 中相同 `task_id` 的描述。 |
| `status` | 状态机最终任务状态映射。 |
| `attempt_count` | 该任务的有效失败尝试次数，加上最终成功尝试；跳过任务使用实际失败尝试次数。 |
| `needs_review` | `skipped` 或 `failed` 为 `true`；正常完成默认 `false`。 |

状态映射：

| Task State Machine | task_results.status |
|---|---|
| `completed` | `completed` |
| `skipped` | `skipped` |
| 中断时仍为 `pending` | `unverified` |
| 明确结束且无法完成、但未采用跳过流程 | `failed` |

`partially_completed` 是一次状态机判断，不是持久化任务状态。已经完成的任务写为 `completed`，剩余任务继续保持待完成；中断时才映射为 `unverified`。

### 2. roleplay_result 映射

Roleplay 模块结果直接归一化到既有：

```json
{
  "completed_states": [],
  "skipped_tasks": [],
  "unverified_tasks": [],
  "attempt_history": []
}
```

- `completed_states`：状态机已结束的课程状态 ID。
- `skipped_tasks`：最终状态为 `skipped` 的任务 ID。
- `unverified_tasks`：中断时仍未验证的任务 ID。
- `attempt_history`：只保存任务判断、状态转移和尝试次数相关数据，不保存完整固定聊天文本。

AI Service 的分析结果不能直接写入 `task_results`。必须先经过 Task State Machine，再由 Learning Engine 整合。

## 六、language_result 生成规则

`language_result` 与 `task_results` 独立。用户已经完成现实任务时，轻微语言问题不能修改任务状态。

### 1. grammar

AI 反馈类型为 `grammar` 时写入 `language_result.grammar`，并按统一错误格式加入 `language_result.errors`。

- 不影响理解：`minor`，通常 `needs_review: false`。
- 影响理解：`major`，可以 `needs_review: true`。

### 2. wording

可理解但不自然的表达写入 `language_result.wording`，并保存推荐表达。

例如 `One table for me.`：

- 相关任务仍可为 `completed`。
- 语言反馈为 `wording`、`minor`。
- 默认 `needs_review: false`。

### 3. pronunciation

发音反馈写入 `language_result.pronunciation`：

- 有口音但仍可理解：`minor`、`needs_review: false`。
- 发音影响理解：`major`、`needs_review: true`。
- ASR、录音或网络异常不生成 pronunciation 错误。

### 4. task

`task` 不是语言分类，不能新增 `language_result.task` 字段。

任务最终状态写入 `task_results`。若第三次有效尝试后仍无法完成，可以生成统一错误对象：

- `type: task`
- `source: roleplay`
- `target_id: task_id`
- `severity: major`
- `needs_review: true`

由于现有模板只有统一的 `language_result.errors` 错误容器，该 `task` 错误对象进入 `language_result.errors`；但它不能替代或修改 `task_results`。

### 5. natural_expression 与 errors

其他自然表达优化写入 `language_result.natural_expression`。

所有需要保留的 grammar、wording、pronunciation 和 task 问题统一生成错误对象并写入 `language_result.errors`。错误对象必须包含：

`error_id`、`type`、`source`、`target_id`、`user_input`、`expected`、`description`、`severity`、`suggestion`、`needs_review`

技术异常、空回答、未提交内容和用户否认的 ASR 转写不得进入任何语言数组或错误数组。

## 七、review_items 生成规则

`review_items` 不复制错误内容，只引用 `language_result.errors` 中 `needs_review: true` 的错误：

```json
{
  "type": "error",
  "error_id": "error_00001"
}
```

生成复习引用的情况：

- Recognition 复测仍错。
- Spelling 第三次仍错并展示答案。
- Roleplay 中影响理解的 grammar 错误。
- 发音导致表达无法识别。
- 现实任务第三次仍未完成并被跳过或失败。

默认不进入复习：

- 已完成任务的轻微 wording 优化。
- 不影响理解的轻微 grammar 问题。
- 可理解的口音差异。
- 技术异常、空回答和未提交内容。

同一 `error_id` 在 `review_items` 中只引用一次。错误详情由 `language_result.errors` 保存，复习项不重复 `user_input`、`expected` 或 `suggestion`。

## 八、lesson_status 与 recommended_action

### 1. lesson_status

`lesson_status` 只由现实任务完成度决定：

- 4/4 核心任务 `completed`：`fully_completed`。
- 3/4 核心任务 `completed`：`passed`。
- 0-2/4 核心任务 `completed`：`not_passed`。
- 用户中途退出：`interrupted`。

Recognition、Spelling 和轻微语言错误只能影响复习建议，不能直接降低已完成的现实任务状态。

### 2. recommended_action

| 条件 | recommended_action |
|---|---|
| `lesson_status: interrupted` | `resume_lesson` |
| `fully_completed` 且没有 `review_items` | `continue_next_lesson` |
| `fully_completed` 且存在复习内容，或 `lesson_status: passed` | `continue_or_review` |
| `lesson_status: not_passed` | `retry_incomplete_tasks` |

当条件重叠时优先级为：

1. `resume_lesson`
2. `retry_incomplete_tasks`
3. `continue_or_review`
4. `continue_next_lesson`

`recommended_action` 只保存既有枚举值，不保存按钮文案。Summary 再将其转换成中文用户操作。

## 九、整合示例

```json
{
  "lesson_status": "passed",
  "task_results": [
    {
      "task_id": "task_001",
      "name": "State the number of people",
      "status": "completed",
      "attempt_count": 1,
      "needs_review": false
    },
    {
      "task_id": "task_004",
      "name": "Receive the menu and respond appropriately",
      "status": "skipped",
      "attempt_count": 3,
      "needs_review": true
    }
  ],
  "vocabulary_result": {
    "total_words": 10,
    "first_try_correct": 8,
    "retry_correct": 1,
    "wrong_words": ["vocab_002"],
    "needs_review": ["vocab_002"]
  },
  "spelling_result": {
    "total_items": 10,
    "first_try_correct": 7,
    "retry_correct": 2,
    "revealed_answers": 1,
    "mistakes": []
  },
  "recommended_action": "continue_or_review"
}
```

示例省略未展示字段，不代表删除模板中的 `roleplay_result`、`language_result` 或 `review_items`。

## 十、验收要点

- Recognition 只映射到 `vocabulary_result` 和相应复习错误。
- Spelling 的持久化字段保持现有 `spelling_result` 结构；临时 `needs_review` 转换为错误与复习引用。
- Roleplay 任务状态映射到 `task_results`，状态机过程映射到 `roleplay_result`。
- AI 分析结果必须经过 Task State Machine 才能影响任务结果。
- grammar、wording、pronunciation 与 task 错误按既有容器保存，不新增 `language_result.task`。
- `review_items` 只引用需要复习的错误，不重复错误内容。
- `recommended_action` 使用既有四个枚举值和固定优先级。
- `lesson.json` 与 `lesson_result` 职责完全分离。
- 不修改已有 JSON 结构。
