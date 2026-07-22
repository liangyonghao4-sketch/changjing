# MVP 模块接口字段规范

## 一、设计目标

本规范定义 MVP 各模块的输入数据、输出数据和数据责任，保证页面层、Learning Engine、AI Service、Task State Machine 与 `lesson_result` 之间的数据传递统一。

## 二、通用原则

1. `lesson.json` 只保存课程配置。
2. `lesson_result` 只保存用户学习结果。
3. 模块不能直接修改其他模块数据。
4. 所有流程由 Learning Engine 统一调度。
5. AI Service 不能直接决定任务完成、课程状态或写入 `lesson_result`。
6. 所有模块产生的错误都使用《错误反馈数据规范》定义的统一错误对象。
7. 本文中的模块输出是传给 Learning Engine 的结果，不代表模块可以直接持久化用户结果。

## 三、接口总览

```text
lesson.json
    ↓
Learning Engine
    ├─ Scene
    ├─ Recognition
    ├─ Spelling
    ├─ Roleplay
    │    ├─ user_input → AI Service → Task State Machine
    │    └─ language feedback
    └─ Summary ← lesson_result
```

## 四、Scene 模块接口

### 输入

来源：`lesson.content.scene`。

字段：

- `scene_id`
- `image_path`
- `visible_words`
- `hotspots`

### 输出

输出对象名：`scene_result`。

```json
{
  "completed": true,
  "learned_words": ["restaurant", "menu"]
}
```

Scene 只负责场景理解和词汇学习进度，不负责生成现实任务完成结果，也不直接写入 `task_results`。

## 五、Recognition 模块接口

### 输入

来源：`lesson.content.vocabulary` 及 `lesson.content.recognition`。

每个目标词需要使用：

- `word`
- `audio` 或发音配置
- `options`

### 输出

输出对象名：`recognition_result`。

```json
{
  "total_words": 10,
  "first_try_correct": 8,
  "retry_correct": 1,
  "wrong_words": ["entrance"]
}
```

Recognition 只提供认词结果，不负责生成复习计划。Learning Engine 根据结果生成用户结果中的复习相关内容。

## 六、Spelling 模块接口

### 输入

来源：`lesson.content.spelling`，包括对话、句子、空位、答案和尝试规则。

### 输出

输出对象名：`spelling_result`。

输出必须映射到既有用户结果字段：

- `total_items`
- `first_try_correct`
- `retry_correct`
- `revealed_answers`
- `mistakes`

模块内部可以返回统一的 `errors` 中间结果，但写入 `lesson_result` 时必须转换为既有 `spelling_result.mistakes` 和统一错误记录，不得新增另一套持久化错误格式。

示意：

```json
{
  "total_items": 10,
  "first_try_correct": 8,
  "retry_correct": 1,
  "revealed_answers": 1,
  "mistakes": [
    {
      "word": "entrance",
      "user_input": "enterance",
      "attempts": 3
    }
  ]
}
```

错误对象若需要进入统一错误记录，必须符合 [错误反馈数据规范](../产品规格/错误反馈数据规范.md)。

## 七、Roleplay 模块接口

Roleplay 分为用户输入、AI Service 返回和 Task State Machine 输出三个层级。

### 7.1 用户输入层

输入对象示例：

```json
{
  "text": "One, please"
}
```

如果使用语音，语音处理结果也必须经过统一输入边界；ASR 或录音技术失败不作为语言错误。

### 7.2 AI Service 返回层

AI Service 只负责语义理解、实体提取和语言反馈，示例：

```json
{
  "intent": "provide_people_number",
  "entities": {
    "people": 1
  },
  "language_feedback": null,
  "confidence": 0.95
}
```

AI Service 不得直接返回 `lesson_completed`，不得直接修改 `task_results` 或课程状态。

### 7.3 Task State Machine 输出层

示例：

```json
{
  "task_id": "task_001",
  "status": "completed",
  "next_state": "state_002"
}
```

Task State Machine 根据当前状态、AI 语义结果和已有任务结果输出任务判断。允许的主要判断包括：

- `task_completed`
- `partially_completed`
- `cannot_progress`

一个回答可以完成多个任务；部分完成时只追问未完成任务。任务状态结果由 Learning Engine 汇总后写入 `lesson_result`。

## 八、Summary 模块接口

### 输入

输入：`lesson_result`。

### 输出

输出对象名：`summary_view_data`。

```json
{
  "status": "passed",
  "completed_tasks": 3,
  "review_items": []
}
```

Summary 只负责将 `lesson_result` 转换为展示数据，不能重新判断任务是否完成、不能修改课程状态，也不能生成新的评分体系。

## 九、Learning Engine 接口

### 责任

Learning Engine 负责：

- 页面流程控制。
- 模块调用。
- 当前状态保存。
- 中断与恢复编排。
- 汇总模块结果。
- 生成 `lesson_result`。

### 输入

- `lesson.json` 课程配置。
- 页面层提交的用户输入。
- AI Service 返回的语义和语言分析结果。
- Task State Machine 返回的任务判断。

### 输出

- 当前模块状态。
- 下一模块状态。
- 当前模块结果。
- 最终 `lesson_result`。
- Summary 所需的结果数据。

Learning Engine 是模块之间的唯一流程调度边界。页面和模块不能绕过它直接修改其他模块结果。

## 十、错误数据接口

所有模块产生错误时，统一进入错误处理数据流，并使用统一错误对象：

```json
{
  "error_id": "",
  "type": "",
  "source": "",
  "target_id": "",
  "user_input": "",
  "expected": "",
  "description": "",
  "severity": "",
  "suggestion": "",
  "needs_review": true
}
```

模块不得各自创建互不兼容的错误格式。Learning Engine 负责将错误映射到 `lesson_result` 对应区域；`task_results` 与 `language_result.errors` 仍然分离。

## 十一、接口验收规则

- [ ] Scene 输入来自 `lesson.content.scene`。
- [ ] Recognition 输入来自课程词汇和认词配置。
- [ ] Spelling 输出可映射到既有 `spelling_result` 字段。
- [ ] Roleplay 遵循“用户输入 → AI Service → Task State Machine”三层边界。
- [ ] AI 不直接决定任务完成或课程状态。
- [ ] Summary 只读取 `lesson_result`。
- [ ] Learning Engine 统一调度所有模块。
- [ ] 错误对象遵守统一错误反馈规范。
- [ ] 不修改 `lesson.json` 或 `lesson-result-template.json` 结构。

