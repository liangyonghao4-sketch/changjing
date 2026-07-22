# UI 原型说明

## 课程页面结构

每课固定五页：

1. 场景词汇学习
2. 认词确认
3. 对话拼写练习
4. AI 场景对话
5. 本课总结

## 界面语言

按钮、提示和任务使用中文；英文、音标和英文句子作为学习内容。

## 视觉语言

统一使用温暖、卡通、生活化场景插画风格，所有场景保持统一视觉语言。场景图使用干净底图，单词标签由前端覆盖，不把文字永久生成在图片中。

## 当前课程视觉参考

产品顶层主页原型位于 `assets/images/prototype/00-product-home-page.png`。该页面负责继续当前学习、浏览多个生活场景和展示总体学习信息，并为未来新增场景保留扩展空间。

Restaurant 场景内部的五课路径原型位于 `assets/images/prototype/restaurant-course-path-page.png`。用户从产品主页进入 Restaurant 后，才查看该场景的 Lesson 1–5 路径；它不承担产品总主页职责。

以上两个页面都不替代每课固定的五页学习流程，当前仅完成原型设计，确认后再进行 React 实现。

Restaurant Lesson 1 以 `assets/images/prototype/` 根目录内的五张图片作为唯一视觉参考：

- `01-vocabulary-page.png`：场景词汇学习页
- `02-recognition-page.png`：认词确认页
- `03-spelling-page.png`：对话拼写练习页
- `04-roleplay-page.png`：AI 场景对话页
- `05-summary-page.png`：本课总结页

Restaurant Lesson 2 以 `assets/images/prototype/restaurant-lesson-02/` 内的五张图片作为唯一视觉参考，文件名称和五页用途与 Lesson 1 一一对应。

Restaurant Lesson 3–5 的开发原型分别位于：

- `assets/images/prototype/restaurant-lesson-03/`：修改点餐要求
- `assets/images/prototype/restaurant-lesson-04/`：处理点餐问题
- `assets/images/prototype/restaurant-lesson-05/`：结账离店综合挑战

每个目录均包含 `01-vocabulary-page.png`、`02-recognition-page.png`、`03-spelling-page.png`、`04-roleplay-page.png`、`05-summary-page.png` 五张图片。这 15 张图片已经用于 Lesson 3–5 的网页开发，现作为对应课程的开发视觉参考。正式页面继续复用统一 React 外壳和学习引擎，课程内容分别从 `content/restaurant/lesson-03/lesson.json`、`lesson-04/lesson.json` 和 `lesson-05/lesson.json` 读取。

Lesson 3–5 的 Scene 原型继续遵守视觉锚点规则：只选择能够在场景中明确找到的 7 个词；每个标签必须靠近对应人物、物品或可观察状态；标签使用紧凑固定尺寸并显示中文、英文和美式音标；不得遮挡人物面部、手部或关键物品，也不得使用自动布局代替人工确认位置。

原型图中的文字和标签仅用于表达目标视觉与内容结构。正式实现仍须从对应 `lesson.json` 动态读取课程内容，以 React 重建标签、按钮、列表、学习状态和音频交互，禁止把整张原型图直接作为运行页面。

开发具体课程时，只使用该课程对应的五张原型作为视觉标准；通用 React 外壳和交互逻辑可以复用，但课程内容必须来自对应的 `lesson.json`。

开发时禁止自行重新设计布局、增加 AI 学习伙伴等未经确认的元素、改变统一的暖色卡通风格、把五个页面合并成一页，或在场景词汇页加入对话内容。仅允许根据原型实现交互、适配屏幕尺寸，并将静态元素转换为真实组件。
