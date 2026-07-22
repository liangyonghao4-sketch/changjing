# Restaurant Lesson 1 MVP 开发任务拆分

## 一、文档目标

本文件定义 Restaurant Lesson 1 MVP 的开发顺序、任务边界和对应验收依据，执行链路为：

产品规格 → 开发任务 → 验收标准

当前文档只用于第三阶段开发准备，不代表已经开始开发。

## 二、MVP 范围

当前 MVP 只实现 Restaurant Lesson 1，包含：

- Scene
- Recognition
- Spelling
- AI Roleplay
- Summary

当前不包含：

- 用户登录
- 社交功能
- AI 学习伙伴
- 积分系统
- 商城
- 多场景扩展
- 高级学习推荐

## 三、开发任务顺序

### Task 001：项目基础结构

目标：建立 MVP 运行环境。

范围：

- 项目目录
- 资源目录
- 内容目录

验收：项目可以启动。

边界：不在此任务中增加用户系统、社交功能或其他未确认模块。

### Task 002：课程数据读取

目标：读取 `content/restaurant/lesson-01/lesson.json`。

范围：

- 加载课程信息
- 加载任务目标
- 加载词汇
- 加载训练配置

验收：课程内容可以由 JSON 配置生成；不将用户学习结果写入课程配置。

### Task 003：Scene 页面

目标：实现场景图片学习。

依据：

- `assets/images/prototype/01-vocabulary-page.png`
- `assets/images/scenes/lesson-01-entry.png`

范围：

- 场景展示
- 词汇热点
- 单词学习

验收：页面布局和视觉表现符合原型图；展示餐厅 Lesson 1 的 7 个场景词汇；文字标签由前端覆盖。

边界：不得自行重新设计布局，不加入对话内容、AI 学习伙伴或未经确认的动画元素。

### Task 004：Recognition 模块

目标：实现认词训练。

范围：

- 美式英语发音播放
- 四个英文选项
- 题目和选项随机
- 错误记录
- 错误词只复测一次
- 第二次仍错误进入重点复习

验收：符合 Recognition 规则，不使用中文选项、固定答案位置或无限重复测试。

### Task 005：Spelling 模块

目标：实现基于真实对话的拼写训练。

范围：

- 对话句子填空
- 用户手动输入
- 每题最多 3 次机会
- 第三次错误显示正确答案
- 错误记录

验收：符合 Spelling 规则；对话顺序固定、每句只有一个空、不提供选项；错误结果进入独立用户学习结果。

### Task 006：AI Roleplay 模块

目标：实现餐厅 Lesson 1 的现实任务对话。

范围：

- 任务状态机
- 任务语义判断
- 多答案支持
- 部分完成后的追问
- 轻微与严重错误处理
- 单任务三次尝试
- 跳过规则

验收：通过 [restaurant-lesson01-roleplay-test-cases.md](../测试标准/restaurant-lesson01-roleplay-test-cases.md)。不得使用固定答案匹配或要求唯一标准答案。

### Task 007：lesson_result 生成

目标：记录用户学习结果。

范围：

- 任务完成结果
- 词汇结果
- 拼写结果
- AI 对话结果
- 语言结果
- 错误记录
- 复习项目
- 下一步建议

验收：符合 [lesson-result-template.json](../../data/schemas/lesson-result-template.json)；`lesson.json` 只保存课程配置，`lesson_result` 只保存用户结果。

### Task 008：Summary 页面

目标：展示用户学习结果。

读取：`lesson_result`。

展示：

- 课程状态
- 现实任务完成情况
- 词汇结果
- 拼写结果
- AI 交流反馈
- 重点复习
- 下一步建议

验收：符合 [Summary展示规则](../产品规格/Summary展示规则.md) 和 [Summary状态示例](../产品规格/Summary状态示例.md)，不增加综合分数、排名或考试模式。

## 四、开发原则

1. `lesson.json` 只负责课程配置。
2. `lesson_result` 只负责用户结果。
3. UI 必须参考 `assets/images/prototype/` 中的现有原型图。
4. AI Roleplay 必须使用语义判断和任务状态机，不能使用固定答案匹配。
5. 不增加未确认功能。
6. 发现规则缺失时先记录问题，不自行修改产品方向。
7. 任何开发任务完成后，必须使用对应验收标准核对。

## 五、当前规划边界

本任务拆分不包含代码实现、项目初始化、前端页面、AI 接口、数据库、用户系统或超出 Restaurant Lesson 1 MVP 的功能。

