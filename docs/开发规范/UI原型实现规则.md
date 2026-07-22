# UI 原型实现规则

## 一、目的

本规范用于确保 AI English Learning Engine 的开发遵循“原型驱动开发”：每个页面以已确认的 UI 原型为唯一视觉标准，并以 React 实现真实交互。

## 二、核心规则

1. UI 原型是视觉标准，不是静态图片页面。
2. React 必须实现真实交互，包括点击、输入、播放、状态变化和页面流程控制。
3. 禁止直接使用完整 UI 图片替代页面实现。
4. 禁止自行重新设计布局、视觉风格、元素位置或内容结构。
5. 原型图片可以作为开发对照、视觉参考或局部素材来源，但不能承载本应由 React 组件负责的文字、按钮、学习状态或交互。

## 三、页面实现边界

- 页面布局、视觉风格、元素位置和内容结构必须与对应原型一致。
- 课程内容、词汇、场景图片和学习状态必须由课程数据和 React 组件动态渲染。
- 按钮必须是 React 按钮；标签必须是可交互 React 元素；学习进度必须由页面或 Learning Engine 状态驱动。
- 场景底图可使用正式素材，学习文字、词汇标签、发音入口和学习状态不能永久写入图片。
- 未确认的功能、元素、动画或视觉风格不得加入页面。

## 四、五页面视觉基线

五个学习页面分别以以下原型为视觉基线：

- Scene：[`01-vocabulary-page.png`](../../assets/images/prototype/01-vocabulary-page.png)
- Recognition：[`02-recognition-page.png`](../../assets/images/prototype/02-recognition-page.png)
- Spelling：[`03-spelling-page.png`](../../assets/images/prototype/03-spelling-page.png)
- Roleplay：[`04-roleplay-page.png`](../../assets/images/prototype/04-roleplay-page.png)
- Summary：[`05-summary-page.png`](../../assets/images/prototype/05-summary-page.png)

Restaurant Lesson 2 的五页视觉基线位于 [`assets/images/prototype/restaurant-lesson-02/`](../../assets/images/prototype/restaurant-lesson-02/)，并按相同文件名称对应 Scene、Recognition、Spelling、Roleplay 和 Summary。实现 Lesson 2 时使用该目录，不以 Lesson 1 的课程文字或场景内容替代。

五页统一使用由 React 实现的公共页面外壳：

- 左侧导航
- 顶部 Lesson 信息与进度
- 主学习内容区域
- 右侧状态或学习信息区域
- 当前模块确认的操作区域

Scene 的课程内容来源必须是 `lesson.json`，并经 `lessonDataInterface` 提供给页面。词汇点击、释义显示、发音入口和页面学习状态必须可交互。其他模块继续遵守各自已确认的数据接口，不能因视觉重构绕过 Learning Flow Engine。

## 五、Scene 视觉锚点实现规则（已确认规则）

- `hotspots` 点击区域必须覆盖正式底图中的真实学习目标，不得把标签当作装饰元素随意摆放。
- `label_position` 必须由课程 JSON 逐词配置；React 组件只负责读取和渲染，不得在 CSS 或组件内部写死某个课程的标签坐标。
- 标签必须靠近对应人物、物品或环境区域，并避开人物面部、关键物品和重要场景信息。
- 人物、物品和整体环境词必须分别锚定人物、物品和整体场景，不能用相邻但错误的视觉对象代替。
- 标签使用统一固定尺寸，点击区域与标签尺寸互不影响；禁止根据 hotspot 的 `width`、`height` 拉伸标签。
- 正式页面必须检查所有标签无明显重叠、无边缘裁切，并确认点击真实对象或对应标签都能打开同一个词汇学习内容。
- 后续所有场景和课程均沿用本规则。更换底图时必须重新校准坐标，不得复制上一张图片的标签位置。

## 六、验收

- [x] 五页视觉结构与对应原型一致。
- [x] 五页共用统一导航、课程头部和五步进度组件。
- [x] 页面未使用完整 UI 截图。
- [x] 所有交互元素均由 React 渲染。
- [x] 课程数据来自既定 JSON 数据流。
- [x] 已移除临时 Emoji、静态占位区域和页面重复外壳。
- [x] 未加入积分、连胜、用户信息或其他未确认功能。
- [x] 已在原型桌面尺寸与窄屏尺寸检查区域比例和横向溢出。
- [x] Scene 热点与正式图片中的人物、物品和环境目标对应。
- [x] Scene 标签靠近对应目标，未遮挡关键内容、未明显重叠或超出图片边界。
