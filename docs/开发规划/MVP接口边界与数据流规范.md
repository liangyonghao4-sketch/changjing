# MVP 接口边界与数据流规范

## 一、文档目标

本规范定义 Restaurant Lesson 1 MVP 中页面、Learning Engine、AI Service、Task State Machine、课程配置和用户结果存储之间的职责与数据流。

本文件只定义模块边界和数据流，不定义代码实现、组件实现或具体 AI 接口。

## 二、总体数据流

```text
lesson.json
    ↓
页面层 ←→ Learning Engine ←→ Task State Machine
                         ↓              ↑
                    AI Service          │
                         ↓              │
                    语义/反馈结果 ──────┘
                         ↓
                    lesson_result
                         ↓
                    数据存储
```

页面层只负责展示和收集用户输入；Learning Engine 负责课程流程编排；Task State Machine 负责现实任务状态判断；AI Service 负责语义理解和表达反馈；数据存储负责保存进度与用户结果。

## 三、页面层职责

页面层包含 Scene、Recognition、Spelling、Roleplay 和 Summary 五个页面模块。

页面层负责：

- 展示原型规定的界面。
- 从 Learning Engine 请求当前模块状态和展示数据。
- 收集点击、键盘输入和录音输入。
- 将用户输入提交给 Learning Engine。
- 展示 Learning Engine 返回的任务状态、反馈和结果。

页面层不负责：

- 直接读取并修改 `lesson.json` 内部规则。
- 直接调用 AI 模型。
- 自行决定任务是否完成。
- 自行决定课程最终状态。
- 把用户结果写回课程配置。

## 四、Learning Engine 职责

Learning Engine 是课程流程的统一编排层，负责：

- 加载课程配置。
- 管理 Scene → Recognition → Spelling → Roleplay → Summary 流程。
- 保存当前模块和当前进度。
- 调用对应模块处理输入。
- 调用 Task State Machine 判断现实任务状态。
- 汇总模块结果并生成 `lesson_result`。
- 触发进度保存和中断恢复。

Learning Engine 不直接替代 AI Service 的语义理解，也不把页面展示逻辑写入课程配置。

## 五、AI Service 职责

AI Service 是可替换的外部能力适配边界，负责：

- 语音输入的转写或相关输入处理。
- 用户表达的语义理解。
- 发音、语法、用词和自然表达反馈。

AI Service 不负责：

- 修改任务结果。
- 决定课程完成状态。
- 绕过 Task State Machine 推进课程。
- 使用固定答案匹配替代语义判断。
- 直接写入 `lesson_result`。

AI 返回的信息必须交给 Learning Engine 和 Task State Machine 处理。

## 六、Task State Machine 职责

Task State Machine 只负责根据当前任务状态、用户回答语义和已完成任务判断状态转移。

它负责：

- 读取当前 `state_id` 和活动任务。
- 接收 AI Service 提供的语义判断结果。
- 产生 `task_completed`、`partially_completed` 或 `cannot_progress`。
- 支持一个回答完成多个任务。
- 只追问未完成的任务。
- 管理单个现实任务最多 3 次尝试。
- 在第三次失败后允许跳过并标记复习。

它不负责：

- 生成页面布局。
- 直接调用具体 AI 模型。
- 把轻微语言问题改判为任务失败。
- 单独决定课程最终状态；课程状态由 Learning Engine 结合 `completion_rules` 计算。

## 七、lesson.json 数据流

课程配置读取方向为：

```text
content/restaurant/lesson-01/lesson.json
        ↓
课程配置加载层
        ↓
Learning Engine
        ↓
各模块读取自己的配置片段
```

`lesson.json` 只读使用，负责提供：

- 场景配置。
- 目标词汇。
- Recognition 配置。
- Spelling 配置。
- Roleplay 任务和状态机配置。
- Summary 配置。
- `completion_rules`。

用户输入、错误记录、进度和学习结果不得写回 `lesson.json`。

## 八、lesson_result 生成流程

```text
用户开始 Lesson
    ↓
创建 attempt_id 和进行中记录
    ↓
各模块提交已完成结果
    ↓
Learning Engine 汇总任务、词汇、拼写、Roleplay 和语言结果
    ↓
Task State Machine 提供任务状态
    ↓
按 completion_rules 计算课程状态
    ↓
生成 lesson_result
    ↓
保存并提供给 Summary
```

`lesson_result` 保存用户实际表现，包括任务结果、词汇结果、拼写结果、Roleplay 结果、语言结果、错误记录、复习项目和下一步建议。它与 `lesson.json` 完全分离。

## 九、学习模块输入输出

### 1. Scene

输入：`content.scene`、场景底图路径、可见词汇和热点配置。

输出：用户完成的场景词汇学习进度、已查看内容和模块完成状态。

Scene 不输出现实任务完成结果，也不直接修改 `task_results`。

### 2. Recognition

输入：目标词汇、发音配置、四选一选项配置和复测规则。

输出：认词首次结果、复测结果、错误词和需要复习的词汇，写入结果汇总，不写回课程配置。

### 3. Spelling

输入：固定顺序的对话句子、单空填空、正确答案和三次尝试规则。

输出：首次正确、重试正确、显示答案数量、拼写错误和复习项目。

### 4. Roleplay

输入：场景上下文、角色、当前任务状态、任务列表和用户语音/文本输入。

处理：AI Service 返回语义和语言反馈，Task State Machine 判断任务结果和状态转移。

输出：任务状态、完成状态、跳过任务、未验证任务、尝试历史和语言错误。

### 5. Summary

输入：最终或中断的 `lesson_result`。

输出：用户可见的课程状态、现实任务完成情况、词汇结果、拼写结果、AI 交流反馈、重点复习和下一步建议。

Summary 只读取结果，不重新判断任务，也不修改课程结果。

## 十、AI 权限边界

AI 负责：

- 语义理解。
- 表达反馈。
- 在需要时提供发音、语法、用词和自然表达方面的分析。

AI 不负责：

- 修改任务结果。
- 决定课程完成状态。
- 绕过任务状态机。
- 强制用户使用唯一标准答案。

任务状态和课程结果必须由既定引擎规则计算。

## 十一、错误处理数据流

```text
用户输入
    ↓
输入/技术状态检查
    ├─ ASR、录音、网络异常 → 技术异常处理 → 保存状态，不生成语言错误
    ↓
AI Service 语义与语言分析
    ↓
Task State Machine 任务判断
    ├─ task_completed / partially_completed / cannot_progress
    ↓
Learning Engine 分离保存
    ├─ task_results：现实任务结果
    └─ language_result.errors：语言错误与反馈
    ↓
review_items 引用需要复习的错误
```

技术异常不能记录为 pronunciation、grammar 或 wording 错误，也不能将未提交内容计入错误。轻微语言问题可以生成错误反馈，但不能直接改变已完成的任务状态。

## 十二、模块之间禁止直接调用的规则

- 页面不得直接调用 AI Service。
- 页面不得直接修改 Task State Machine 状态。
- 页面不得直接写入 `lesson_result`。
- AI Service 不得直接修改 `task_results` 或课程状态。
- Scene、Recognition、Spelling、Roleplay 页面不得互相直接调用内部规则。
- 各模块不得直接修改其他模块的结果。
- Summary 不得反向修改课程结果或重新计算任务状态。
- 任何跨模块数据流必须经过 Learning Engine。
- 任何 AI 语义结果必须经过 Task State Machine 后才能影响任务结果。

## 十三、架构验收边界

- [ ] 页面层只展示和收集输入。
- [ ] Learning Engine 统一编排五阶段流程。
- [ ] AI Service 与具体模型解耦。
- [ ] Task State Machine 负责任务判断和状态转移。
- [ ] `lesson.json` 只作为课程配置来源。
- [ ] `lesson_result` 只保存用户学习结果。
- [ ] 技术异常与语言错误分离。
- [ ] Summary 只读取结果，不重新判断任务。
- [ ] 模块之间不绕过 Learning Engine 直接调用。

