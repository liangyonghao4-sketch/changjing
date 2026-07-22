# MVP 最终验收报告

## 1. 验收信息

- 验收对象：AI English Learning Engine V1.0 — Restaurant Lesson 1 MVP
- 验收日期：2026-07-14
- 验收流程：创建 attempt → Scene → Recognition FIRST_ROUND → Recognition RETRY_ROUND → Spelling → Roleplay → lessonResultBuilder → completeLessonAttempt → Summary
- 验收原则：不新增功能，不修改架构，只验证当前实现
- 总体结论：**核心学习闭环已打通，但尚未达到 MVP 最终完成标准。**

未通过最终验收的主要原因：

1. Roleplay 页面可以产生语言表达建议，但该反馈没有进入最终 `roleplay_result` 和 `lesson_result.language_result`。
2. LocalStorage 可以恢复当前模块，但 Recognition、Spelling、Roleplay 的模块内题号、已提交答案和状态机进度尚未自动保存与恢复。

## 2. 测试方法

本次验收采用以下方式：

1. 浏览器实际完成一次 Restaurant Lesson 1 全流程。
2. 使用确定性模块数据验证 Recognition、Spelling 和 Roleplay 边界场景。
3. 验证 Learning Flow Engine、lessonResultBuilder 和 lessonResultStorage 的连接结果。
4. 验证 interrupted attempt、completed attempt 和多次 attempt 历史记录。
5. 静态检查 Summary 数据来源，并通过完成后刷新验证持久化结果。
6. 执行生产构建和 JSON 解析检查。

## 3. 总体验收结果

| 验收项 | 结果 | 说明 |
| --- | --- | --- |
| 创建 attempt | 通过 | 进入 Lesson 自动创建唯一 `attempt_id`，初始状态为 `learning`。 |
| Scene → Recognition | 通过 | Scene 按钮经 Learning Flow Engine 进入 Recognition。 |
| Recognition FIRST_ROUND | 通过 | 首轮覆盖 10 个目标词，每词只能提交一次。 |
| Recognition RETRY_ROUND | 通过 | 首轮错误词进入复测队列，每词仅复测一次，队列清空后才完成。 |
| Recognition 结果统计 | 通过 | `total_words`、`first_try_correct`、`retry_correct`、`wrong_words`、`needs_review` 统计正确。 |
| Spelling 完整流程 | 通过 | 10 个对话填空可以依次完成并生成模块结果。 |
| Spelling 第三次错误 | 通过 | 第三次错误后显示正确答案、中文释义和完整句子，并进入复习。 |
| Roleplay 正常任务流程 | 通过 | 一个回答可完成多个任务，4 个现实任务可以完整结束。 |
| Roleplay 三次失败 skip | 通过 | 同一任务第三次有效失败后标记 skipped，并继续剩余任务。 |
| 任务完成与语言准确度分离 | 部分通过 | 语言表达不自然时任务仍 completed；但语言反馈未保存到最终结果。 |
| lessonResultBuilder | 通过 | 三个模块结果齐全时自动生成最终 `lesson_result`。 |
| completeLessonAttempt | 通过 | 最终 attempt 状态变为 `completed`，保存 `completed_time` 和 `lesson_result`。 |
| Summary 展示 | 通过 | 完成后自动进入 Summary，展示任务、词汇、拼写、复习和下一步建议。 |
| Summary 只读 lesson_result | 通过 | Summary 不读取 `lesson.json` 重新判断结果；刷新后从 completed attempt 恢复相同结果。 |
| 中断恢复当前模块 | 通过 | 刷新后仍回到已保存的当前模块。 |
| 中断恢复模块内进度 | 未通过 | Recognition 刷新后回到第 1 题，已提交题目未恢复。其他模块同样未接入过程保存。 |
| 历史 attempt 不覆盖 | 通过 | 第二次学习创建不同 attempt，第一次 completed attempt 保持不变。 |
| 生产构建 | 通过 | Vite 构建成功，45 个模块完成转换。 |

## 4. 浏览器完整用户流程结果

### 4.1 attempt 与 Scene

- 打开 Lesson 后创建：`attempt_e5285257-00b8-4065-a1e9-62fbd897b123`。
- 初始页面为 Scene。
- 点击“开始认词确认”后进入 Recognition。
- URL 保留同一 `attempt_id`，页面没有创建重复 attempt。

结果：**通过。**

### 4.2 Recognition FIRST_ROUND 与 RETRY_ROUND

实际首轮结果：

- 总题数：10。
- 首轮正确：3。
- 首轮错误：7。
- 首轮全部完成后进入 7 题复测队列。

实际复测结果：

- 复测正确：4。
- 复测仍错：3。
- 3 个词进入 `wrong_words` 和 `needs_review`。
- 7 个错误词全部处理后才进入 Spelling。

结果：**通过。** 原 Task 009 的 Recognition 复测阻断未再次出现。

### 4.3 Spelling

第一题连续输入三次错误：

1. 第一次显示剩余 2 次。
2. 第二次显示剩余 1 次。
3. 第三次显示：
   - 正确答案：`customer`
   - 中文释义：顾客
   - 完整句子：`A customer walks through the entrance.`

其余 9 题使用正确答案完成。最终 Summary 显示：

- 总题数：10。
- 首次正确：9。
- 显示答案：1 次。
- 典型错误：`wrong3 → customer`。

结果：**通过。**

### 4.4 Roleplay

实际对话：

1. 用户：`One table for me.`
   - `task_001` 说明人数：completed
   - `task_002` 请求座位：completed
   - 页面显示表达建议：`A table for one, please.`
2. 用户：`Thank you.`
   - `task_003` 回应入座安排：completed
3. 用户：`Thanks.`
   - `task_004` 回应菜单：completed

现实任务结果为 4/4 completed，课程状态为 `fully_completed`。

结果：

- 任务语义判断：**通过**。
- 一个回答完成多个任务：**通过**。
- 轻微表达问题不改变任务状态：**通过**。
- 语言反馈写入最终结果：**未通过**。

页面对第一句产生了 wording minor 建议，但 `applyRoleplayTurn()` 没有将 `analysis.language_feedback` 写入临时 `roleplay_result`。因此 Builder 收到的 Roleplay 结果不包含语言反馈，Summary 的“用词与表达”仍显示“暂无重点反馈”。

### 4.5 Builder、完成保存与 Summary

Roleplay 完成后，Learning Flow Engine 成功读取：

- `temporary_results.recognition_result`
- `temporary_results.spelling_result`
- `temporary_results.roleplay_result`

随后成功执行：

```text
lessonResultBuilder
→ lesson_result
→ completeLessonAttempt
→ lifecycle_status: completed
→ current_module: summary
```

浏览器最终显示：

- 课程状态：完整完成。
- 现实任务：4/4 completed。
- Recognition：10 个目标词，3 个需复习。
- Spelling：10 题，1 次显示答案。
- 复习项：Recognition 与 Spelling 错误均显示。
- 下一步建议：继续学习 / 复习本课内容。

刷新 Summary 后仍显示同一 completed attempt 的相同结果。

结果：**通过。**

## 5. 专项测试结果

### 5.1 完整通过流程

输入三个模块的完整结果后：

- `lifecycle_status`: `completed`
- `current_module`: `summary`
- `lesson_status`: `fully_completed`
- `lesson_result`: 已保存

结果：**通过。**

### 5.2 有语言错误但任务完成

输入：`One table for me.`

- AI 分析产生 wording minor 建议。
- Task State Machine 完成 `task_001` 和 `task_002`。
- 任务状态没有因轻微表达问题改变。

但最终结果中：

```text
language_result.wording: []
wording error: 未保存
```

结果：**部分通过。** 核心分离原则有效，但反馈数据链路不完整。

### 5.3 Recognition 错误词复测

确定性测试：

```json
{
  "total_words": 10,
  "first_try_correct": 8,
  "retry_correct": 1,
  "wrong_words": ["vocab_010"],
  "needs_review": ["vocab_010"]
}
```

- 复测前不能完成。
- 复测队列仍有词时不能完成。
- 队列清空后可以完成。
- 同一词同一轮不能重复提交。

结果：**通过。**

### 5.4 Spelling 第三次错误

确定性模块结果：

```json
{
  "total_items": 1,
  "first_try_correct": 0,
  "retry_correct": 0,
  "revealed_answers": 1,
  "mistakes": [
    {
      "vocab_id": "vocab_entrance",
      "answer": "entrance",
      "user_input": "enterance",
      "attempts": 3
    }
  ],
  "needs_review": ["vocab_entrance"]
}
```

结果：**通过。**

### 5.5 Roleplay 三次失败 skip

同一现实任务连续三次无法推进后：

- `task_001`: skipped
- `task_002`: completed
- `task_003`: completed
- `task_004`: completed
- `lesson_status`: passed
- `recommended_action`: continue_or_review
- skipped 任务生成复习项

结果：**通过。**

### 5.6 中断恢复

保存层确定性测试：

- interrupted attempt 不生成 `lesson_result`。
- 恢复后状态变回 `learning`。
- `current_module` 可恢复到 Recognition。
- 人工保存的 `current_progress.question_index` 可由保存层读取。

浏览器实际测试：

- Recognition 提交第 1 题后刷新。
- 页面恢复到 Recognition，但回到第 1 题且反馈消失。

原因：页面没有调用 `saveLearningFlowProgress()` 保存题号、已提交结果和队列；初始化页面时也没有使用 `current_progress` 恢复内部状态。

结果：**模块级恢复通过，模块内进度恢复未通过。**

### 5.7 历史 attempt 不覆盖

- 第一次 attempt 完成后保持 `completed` 和原有 `lesson_result`。
- 再次初始化 Lesson 创建新的 `attempt_id`。
- 历史记录数量从 1 增加到 2。
- 两个 attempt ID 不同，旧记录未覆盖。

结果：**通过。**

### 5.8 Summary 只读取 lesson_result

静态检查确认：

- SummaryPage 只接收 `lessonResult`。
- App 从当前 attempt 读取 `lesson_result` 后传入 Summary。
- Summary 不调用 lessonDataInterface、Builder 或任务状态机。
- Summary 不读取 `lesson.json` 判断课程是否完成。

浏览器完成后刷新仍显示相同结果，证明展示来自持久化 completed attempt。

结果：**通过。**

## 6. 发现的问题

### P0：Roleplay 语言反馈未进入最终 lesson_result

数据在以下位置中断：

```text
aiService.language_feedback
→ Roleplay 页面消息可以显示
→ applyRoleplayTurn 未保存
→ roleplay_result 无 language_feedback
→ Builder 无法生成 wording / grammar 等错误
→ Summary 无语言反馈
```

影响：用户已经看到过的表达优化无法进入最终总结、复习系统和能力分析。这是本次“有语言错误但任务完成”验收未完整通过的原因。

建议：保持 AI 不修改任务状态，只把 AI 返回的语言反馈作为本轮 attempt 数据传入 `applyRoleplayTurn` 并保存在 `roleplay_result.attempt_history[].language_feedback`，继续由 Builder 统一生成错误对象。

### P0：模块内学习进度未接入生命周期保存

当前只在模块完成时保存模块结果和下一个 `current_module`。以下过程状态没有自动保存：

- Recognition 当前轮次、题号、attempt_history、retry queue。
- Spelling 当前句子、attempt_history、输入完成状态。
- Roleplay 当前 state、任务状态、有效失败次数和对话结果。

影响：刷新或中断后虽然能回到正确模块，但会从模块开头重新开始，不符合用户结果生命周期规范中的“恢复到最近一次成功保存的位置”和“不重复记录错误”。

建议：各页面只上报过程状态，由 Learning Flow Engine 调用现有 `saveLearningFlowProgress()`；恢复时由引擎向页面提供已保存状态，页面不直接操作 LocalStorage。

### P1：Summary 现实任务显示 task_id，而不是任务名称

最终 Summary 当前显示 `task_001` 至 `task_004`，没有显示“说明用餐人数”“请求座位”等用户可理解名称。

原因：当前 `roleplay_result` 没有提供 Builder 支持的 `task_names` 映射。

影响：不改变课程状态，但降低 Summary 可读性，不符合 Summary 展示任务名称的规格。

建议：由 Learning Engine 从已有 `task_objective.task_list` 提供名称映射，不让页面或 AI生成任务名称。

## 7. 构建与数据检查

- `npm run build`：通过。
- 转换模块数：45。
- `lesson.json`：未修改。
- `lesson-result-template.json`：未修改。
- 未新增功能或重构架构。

## 8. 最终结论

当前 MVP 已完成以下核心能力：

- 五页面连续学习流程。
- Recognition 首轮与一次复测。
- Spelling 三次机会与错误揭示。
- Roleplay 任务状态机与 skip。
- 三个模块结果整合。
- 自动生成并保存最终 `lesson_result`。
- completed attempt 与历史 attempt。
- Summary 持久化展示。

但是，本次明确要求验收的“有语言错误但任务完成”和“中断恢复”均只有部分通过。因此：

**当前版本尚未达到 MVP 最终完成标准。**

完成标准前仍需修复两个 P0 问题：

1. 将 Roleplay 语言反馈传递到最终 `lesson_result`。
2. 将模块内已提交进度接入 Learning Flow Engine 的保存与恢复。

完成后应重新执行本报告中的 5.2 和 5.6 两项，并复核 Summary 任务名称展示。
