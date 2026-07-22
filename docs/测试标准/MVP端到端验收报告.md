# MVP 端到端验收报告

## 1. 报告信息

- 验收对象：AI English Learning Engine V1.0 — Restaurant Lesson 1 MVP
- 验收日期：2026-07-13
- 验收范围：Scene → Recognition → Spelling → Roleplay → Summary
- 验收性质：现状检查，不新增功能，不修改架构
- 构建环境：React + Vite
- 总体结论：**端到端验收未通过**。五个页面和主要模块可独立运行，但尚未连接为可连续完成并保存结果的完整 Lesson 闭环。

## 2. 测试方法

本次验收使用以下方式交叉检查：

1. 静态检查页面入口、模块结果、`lessonResultBuilder`、LocalStorage 保存层和 Summary 数据边界。
2. 执行 `npm run build`。
3. 在本地运行应用，实际检查五个页面及页面按钮。
4. 实际测试 Spelling 三次错误、Roleplay 三次失败、页面刷新和 Summary 空状态。
5. 使用独立模块数据验证 Builder 映射、attempt 生命周期和历史记录保留。

## 3. 总体验收结果

| 验收项 | 结果 | 说明 |
| --- | --- | --- |
| 五个页面可独立打开 | 通过 | Scene、Recognition、Spelling、Roleplay、Summary 均可通过当前 URL 参数入口加载。 |
| 页面连续跳转 | 未通过 | Scene 底部按钮未触发 Recognition；后续模块完成后也没有统一进入下一页面。 |
| 三个模块结果传递 | 未通过 | Recognition、Spelling、Roleplay 的结果保存在各页面局部状态中，没有向 Learning Engine 或 Builder 汇总。 |
| `lesson_result` Builder | 通过（独立模块） | 使用模拟的三个模块结果可生成统一 `lesson_result`，并按现实任务生成课程状态。 |
| LocalStorage attempt 保存 | 通过（独立服务） | 可创建、保存、标记 interrupted、恢复、完成并保留多个 attempt。 |
| 页面与 LocalStorage 集成 | 未通过 | 当前页面没有调用 attempt 创建、进度保存、中断或完成接口。 |
| 中断恢复 | 未通过（端到端） | 刷新 Spelling 页面后，已完成进度和三次错误记录全部重置。 |
| Summary 数据边界 | 通过 | Summary 只接收并展示 `lesson_result`，没有读取 `lesson.json` 重新判断结果。 |
| Summary 完成数据来源 | 未通过（端到端） | 学习页面没有生成并保存最终 `lesson_result`，所以正常流程无法进入带结果的 Summary。 |
| 生产构建 | 通过 | Vite 构建成功，43 个模块完成转换。 |

## 4. 完整流程测试

### 4.1 Scene

结果：**页面通过，流程出口未通过。**

- 页面可以加载 Lesson 信息、正式场景图片、7 个图片词汇热点和右侧 10 个目标词。
- 词汇热点及右侧词汇列表可交互。
- “开始认词确认”和“跳过，进入下一步”是 React 按钮。
- 实际点击“开始认词确认”后 URL 和页面均未变化，未进入 Recognition。
- Scene 当前查看状态只保存在组件内，没有写入 attempt 进度。

### 4.2 Recognition

结果：**首轮结构可用，复测流程存在阻断问题。**

- 可以从课程数据生成 10 个目标词题目和四个英文选项。
- 页面支持选择、提交、反馈、跳过和逐题推进。
- 首轮错误词可加入复测池。
- 复测题复用了同一目标词的 `attempt_history`；页面用“该词是否已有任意 attempt”判断当前题是否关闭，因此复测题进入时会直接处于关闭状态，用户无法选择并提交复测答案。
- 模块完成结果仅保存在 RecognitionPage 局部状态，没有传递给下一模块或 Builder。

### 4.3 Spelling

结果：**单页规则通过，结果传递未通过。**

- 使用 `dialogue_cloze` 句子填空数据，共 10 个填空项。
- 输入去除首尾空格、不区分大小写，并与 `item.answer` 确定性比较。
- 实测第一次错误显示剩余 2 次，第二次错误显示剩余 1 次。
- 实测第三次错误后显示正确答案 `customer`、中文释义和完整句子，并将当前题标记为完成/需复习。
- 最终 `spelling_result` 可在模块内生成，但没有传递至 Builder 或 LocalStorage。

### 4.4 Roleplay

结果：**Mock 状态机流程通过，结果传递未通过。**

- 页面调用链符合 `RoleplayPage → aiService(mock) → taskStateMachine`。
- AI Service 只返回分析结果，任务状态由 Task State Machine 更新。
- 支持一个回答完成多个任务、部分完成和只追问未完成任务。
- 实测连续三次输入 `Hello`：第一次重新引导，第二次简化为 `One person or two people?`，第三次将 `task_001` 标记为 skipped，并继续追问 `task_002`。
- 独立状态机测试确认：一个任务 skipped、其余三个 completed 时，Builder 生成 `passed` 和 `continue_or_review`。
- 当前临时 `roleplay_result` 没有传递至 Builder/LocalStorage；AI 返回的 `language_feedback` 也没有写入临时 Roleplay 结果，因此现有完整流程无法生成真实语言反馈记录。

### 4.5 Summary

结果：**展示边界通过，正常流程入口未通过。**

- Summary 只读取已保存 attempt 中的 `lesson_result`。
- 页面不读取 `lesson.json`，也不重新计算任务状态。
- 无结果时能稳定显示空状态：“暂无可展示的课程结果”。刷新后空状态保持正常。
- 因前四页没有创建/完成 attempt，也没有调用 Builder，用户无法通过当前学习流程得到可展示的 Summary 数据。

## 5. 数据链路测试

### 5.1 当前实际链路

```text
lesson.json
  ↓
lessonDataInterface
  ↓
各页面局部状态

lessonResultBuilder        lessonResultStorage
（独立存在，未接页面）       （独立存在，未接页面）

LocalStorage 中已有 lesson_result
  ↓
Summary
```

### 5.2 目标链路与缺口

```text
Scene
  ↓ 缺少统一流程跳转和进度保存
Recognition result
  ↓ 缺少结果上交
Spelling result
  ↓ 缺少结果上交
Roleplay result
  ↓ 缺少结果上交
lessonResultBuilder
  ↓ 缺少调用
lessonResultStorage
  ↓
Summary
```

### 5.3 Builder 独立验证

使用以下模拟结果完成验证：

- Recognition：10 个目标词，首次正确 8 个，复测正确 1 个，1 个需复习。
- Spelling：10 题，首次正确 8 题，重试正确 1 题，1 题第三次后显示答案。
- Roleplay：4 个核心任务全部 completed。

Builder 输出：

- `lesson_status`: `fully_completed`
- 4 个 `task_results`: `completed`
- Recognition 与 Spelling 复习错误生成 2 个 `review_items`
- `recommended_action`: `continue_or_review`

结论：Builder 的独立映射可以工作，但尚未被页面流程调用。

### 5.4 LocalStorage 生命周期独立验证

独立服务测试结果：

- 可创建唯一 `attempt_id`。
- `learning → interrupted → learning → completed` 状态转换有效。
- 可保存 `current_module`、`current_progress` 和 `temporary_results`。
- 新建第二次 attempt 不覆盖第一次，历史记录数量正确增加。

结论：保存层本身可以工作，但刷新恢复功能尚未接入页面和 Learning Engine。

## 6. 异常场景结果

| 异常场景 | 结果 | 观察 |
| --- | --- | --- |
| 中途刷新 | 未通过 | Spelling 三次错误后的进度在刷新后恢复为第 1 题、0/10，页面状态未持久化。 |
| Summary 空状态 | 通过 | 没有保存结果时显示明确空状态，刷新后仍正常。 |
| 任务 skip | 通过（Roleplay 单页） | 同一任务第三次有效失败后标记 skipped，并继续剩余任务。 |
| 拼写三次错误 | 通过（Spelling 单页） | 第三次显示答案、中文释义和完整句子，并进入需复习状态。 |
| Roleplay 三次失败 | 通过（Roleplay 单页） | 三次有效失败后跳过当前任务，不终止整课。 |
| Recognition 错误词复测 | 未通过 | 复测题被已有首轮 attempt 错误地判定为已关闭。 |
| 技术异常不算语言错误 | 部分通过 | 规则和服务边界已存在；当前没有完整 attempt 集成，无法从最终 `lesson_result` 端到端验证。 |

## 7. 发现的问题

### P0：五页没有统一流程控制

- Scene、Recognition、Spelling、Roleplay、Summary 只是独立页面入口。
- 页面按钮没有形成 Scene → Recognition → Spelling → Roleplay → Summary 的连续流程。
- 影响：MVP 最核心的学习闭环无法完成。

### P0：模块结果没有接入 Builder 和保存层

- 三个模块结果均停留在页面局部状态。
- 没有创建 attempt、保存临时结果、调用 Builder、完成 attempt。
- 影响：Summary 无法获得真实学习结果，刷新恢复也无法工作。

### P0：Recognition 复测题被错误关闭

- 当前关闭条件按目标词统计全部历史 attempt，没有区分首轮和复测阶段。
- 首轮错误已经产生一次 attempt，因此同一词进入复测时立即被视为已完成。
- 影响：已确认的“错误词复测一次”规则无法执行。

### P1：Roleplay 语言反馈未进入模块结果

- 页面消息可以携带 `analysis.language_feedback`，但 `applyRoleplayTurn` 生成的临时结果未保存该反馈。
- 影响：Builder 当前无法从真实 Roleplay 流程生成 grammar、wording、pronunciation、natural_expression 反馈。

### P1：任务名称退化为 task_id

- Builder 支持 `task_names`，但当前 Roleplay 模块结果没有提供任务名称映射。
- 影响：Summary 在真实整合后可能显示 `task_001`，而不是“说明用餐人数”等中文任务名称。

## 8. 修复建议

以下建议仅用于后续开发排期，本次未实施：

1. **先接通 Learning Engine 流程控制。** 由统一流程层负责五页切换，不让页面之间直接互相调用。
2. **接入 attempt 生命周期。** 开始 Lesson 时创建 attempt；每个模块完成或关键进度变化时保存；刷新后从最近保存位置恢复。
3. **建立模块结果上交接口。** Recognition、Spelling、Roleplay 完成后只向 Learning Engine 返回模块结果，由 Learning Engine 汇总。
4. **在 Roleplay 完成后调用 Builder。** Builder 生成最终 `lesson_result`，保存层完成 attempt，然后 Summary 只读取该结果。
5. **修复 Recognition 复测关闭条件。** 当前题是否关闭应按“阶段 + 当前题”判断，不能把首轮 attempt 直接当作复测 attempt。
6. **传递 Roleplay 语言反馈和任务名称。** 保持既有数据职责，不让 AI 直接决定任务结果。
7. **补充自动化回归测试。** 至少覆盖全正确、Recognition 复测、Spelling 三次错误、Roleplay skip、刷新恢复和 Summary 四种课程状态。

## 9. 最终结论

当前项目已具备五个页面、三个学习模块、任务状态机、Builder、LocalStorage 保存层和 Summary 展示层的主要独立能力；但这些能力尚未由 Learning Engine 串联。

因此，Task 009 的结论为：**单模块验收大部分通过，MVP 端到端验收未通过。** 在进入发布验收前，应优先解决三个 P0 问题：统一页面流程、模块结果整合与保存、Recognition 复测阻断。
