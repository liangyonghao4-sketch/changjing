# Roleplay 语义自动测试结果

## 1. 测试信息

- 测试数据源：`docs/测试标准/Roleplay语义测试集.md`
- 课程规则来源：`content/restaurant/lesson-01/lesson.json`
- 状态机实现：`src/engine/taskStateMachine.js`
- 执行工具：`scripts/run-roleplay-semantic-tests.mjs`
- 数据集案例数：20
- 执行时间：2026-07-26T12:25:56.481Z

## 2. 执行方式

`npm run test:roleplay-semantic`

测试工具从 Markdown 表格读取 `user_input`、预期 `extracted_entities`、预期 `understood_intent` 和预期状态机结果。预期 AI 输出作为独立语义 fixture，经结构校验后交给现有 Task State Machine，状态机逻辑不在测试工具中复制。

## 3. 测试汇总

| 项目 | 数量 |
| --- | ---: |
| 总案例 | 20 |
| 通过 | 20 |
| 失败 | 0 |

## 4. 案例结果

| 案例 ID | 类型 | 用户输入 | 结果 | 说明 |
| --- | --- | --- | --- | --- |
| `T1-01` | 标准表达 | `Two people, please.` | 通过 | 符合预期 |
| `T1-02` | 同义表达 | `There are two of us.` | 通过 | 符合预期 |
| `T1-03` | 不自然但可理解 | `We are two people.` | 通过 | 符合预期 |
| `T1-04` | 不应完成 | `Hello.` | 通过 | 符合预期 |
| `T1-05` | 多任务同时完成 | `A table for two by the window, please.` | 通过 | 符合预期 |
| `T2-01` | 标准表达 | `I'd like a table by the window, please.` | 通过 | 符合预期 |
| `T2-02` | 同义表达 | `Can we have a table? Any table is fine.` | 通过 | 符合预期 |
| `T2-03` | 不自然但可理解 | `I want table window.` | 通过 | 符合预期 |
| `T2-04` | 信息不完整 | `I'd like a table, please.` | 通过 | 符合预期 |
| `T2-05` | 多任务同时完成 | `There are three of us. We need a table by the window, please.` | 通过 | 符合预期 |
| `T3-01` | 标准表达 | `Thank you.` | 通过 | 符合预期 |
| `T3-02` | 同义表达 | `Sure.` | 通过 | 符合预期 |
| `T3-03` | 不自然但可理解 | `I sit now.` | 通过 | 符合预期 |
| `T3-04` | 不应完成 | `How many people?` | 通过 | 符合预期 |
| `T3-05` | 多意图与状态边界 | `Sure, and could I see the menu?` | 通过 | 符合预期 |
| `T4-01` | 标准表达 | `Thank you.` | 通过 | 符合预期 |
| `T4-02` | 同义表达 | `Perfect.` | 通过 | 符合预期 |
| `T4-03` | 不自然但可理解 | `Menu good, thanks.` | 通过 | 符合预期 |
| `T4-04` | 不应完成 | `Can I have a table?` | 通过 | 符合预期 |
| `T4-05` | 多意图与状态边界 | `Thanks. We are two people.` | 通过 | 符合预期 |

## 5. 失败详情

无失败案例。

## 6. 测试边界

- 本测试自动验证“预期 AI 语义输出 → Task State Machine”的确定性匹配。
- 本测试不调用真实 AI API，因此不代表真实模型对自然语言的识别准确率。
- AI 分析 fixture 不包含任务完成字段；任务结果只由 Task State Machine 生成。
- 测试未修改课程规则、状态机逻辑或 `lesson_result` 结构。

## 7. 结论

全部 20 个案例通过，课程配置与当前 Task State Machine 的匹配符合语义测试集预期。
