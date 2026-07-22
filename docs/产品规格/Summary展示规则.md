# Summary 展示规则

## 一、设计目标

Summary 不是考试成绩页面，也不是用户之间比较的页面。它的目标是：

1. 告诉用户完成了哪些现实交流任务。
2. 告诉用户哪些内容需要加强。
3. 给出下一步学习建议。

现实任务完成度优先。词汇、拼写、发音和语法错误不能直接否定用户已经完成的现实交流任务。本页面不设计综合分数、排名、用户比较或考试评分。

## 二、固定页面结构

Summary 固定包含六个区域：

1. 课程结果
2. 现实任务完成情况
3. 词汇学习结果
4. 拼写训练结果
5. AI 交流反馈
6. 下一步建议

所有展示内容均从 `lesson_result` 读取，不修改课程配置或用户结果数据结构。

## 三、课程结果

读取 `lesson_result.lesson_status`，转换为用户可理解的状态：

| 状态 | 页面显示 |
|---|---|
| `fully_completed` | 完整完成 |
| `passed` | 本课已过关 |
| `not_passed` | 需要继续练习 |
| `interrupted` | 继续上次学习 |

## 四、现实任务完成情况

读取 `lesson_result.task_results`，展示每个核心任务的当前状态。每项显示任务名称、`status`、`attempt_count` 和 `needs_review`。

示例：

- ✅ 说明用餐人数
- ⚠️ 接收菜单

现实任务区域是 Summary 最重要的展示内容。

## 五、词汇学习结果

读取 `lesson_result.vocabulary_result`，展示：

- 目标词数量：`total_words`
- 首次认对数量：`first_try_correct`
- 复测后正确数量：`retry_correct`
- 需要复习词汇：`needs_review`

不要只显示百分比。示例：“10 个目标词；首次认对 8 个；复测后 9 个；需要复习：`entrance`”。

## 六、拼写训练结果

读取 `lesson_result.spelling_result`，展示：

- 总题数：`total_items`
- 首次正确：`first_try_correct`
- 重试后正确：`retry_correct`
- 显示答案数量：`revealed_answers`
- 典型错误：`mistakes`

错误展示同时显示用户输入和正确答案，例如：

```text
你的输入：enterance
正确：entrance
```

目的在于帮助用户发现错误模式，不把拼写结果转换为综合分数。

## 七、AI 交流反馈

读取 `lesson_result.roleplay_result` 和 `lesson_result.language_result`，但必须分开展示：

### 交流任务完成情况

展示已完成的对话状态、跳过任务和未验证任务等任务结果。

### 语言表达优化

展示发音、语法、用词和自然表达方面的反馈。例如用户说 `One table for me.`，页面可以显示：

```text
交流任务：请求座位 ✅
表达优化：更自然：A table for one, please.
```

不要显示“错误”，因为用户已经完成了现实交流任务。语言反馈不能覆盖任务完成结果。

## 八、语言反馈分类

`language_result` 支持：

- `pronunciation`
- `grammar`
- `wording`
- `natural_expression`

主页面最多展示最重要的 3 条语言反馈，其余内容进入复习范围。

## 九、重点复习

读取 `lesson_result.review_items`，展示需要复习的：

- 单词
- 拼写
- 任务
- 发音
- 语法

每个复习项显示类型、内容和原因，对应字段为 `type`、`id`、`reason`。

## 十、下一步建议

读取 `lesson_result.recommended_action`，转换为用户操作：

| 值 | 用户操作 |
|---|---|
| `continue_next_lesson` | 继续下一课 |
| `continue_or_review` | 继续下一课 / 复习错误 |
| `retry_incomplete_tasks` | 重新练习未完成任务 |
| `resume_lesson` | 继续上次学习 |

## 十一、设计验收标准

- Summary 规则完全基于 `lesson_result` 读取。
- 任务完成度和语言准确度保持分离。
- 不引入分数、排名、用户比较或考试模式。
- 不修改 Lesson 数据结构。
- 不修改 `lesson-result-template.json` 结构。
- 页面结构与当前唯一视觉参考 `assets/images/prototype/05-summary-page.png` 保持一致。

