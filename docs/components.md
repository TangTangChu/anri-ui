# 组件

| 组件 | 说明 |
| --- | --- |
| `AnriButton` | 提供 primary、soft、outline、ghost 四种变体，支持 `to`、`href`、loading 和 icon slot。 |
| `AnriCheckbox` | 受控勾选框，通过 `v-model` 工作，默认 slot 提供标签文案。 |
| `AnriInput` | 提供 default、soft、filled、ghost 四种变体；`invalid` 切换错误态配色；右侧操作区支持预制 action（`allow-clear` 清空、`allow-search` 搜索，回车同样触发 `search` 事件）与可点击的 `action` 插槽；`action-outside` 插槽在输入框外侧渲染操作，自带进出场位移动画（子元素需携带 key）。 |
| `AnriTextarea` | 与 `AnriInput` 共用四种变体与 `invalid` 错误态的多行输入框；`rows` 等原生属性可直接透传；`auto-size` 让高度随内容增长，此时下限用 `min-h-*`、上限用 `max-h-*` 限定。 |
| `AnriSelector` | 提供 pill 和 text 两种变体。 |
| `AnriAlert` | 支持 info、succ、warn、error、important、plain 六种类型；warn 的背景色为 `warning-container`，图标与文字色为 `warning`。 |
| `AnriDialog` | 基于原生 `<dialog>` 渲染在浏览器顶层，打开期间背景不可交互，Tab 在对话框内首尾循环；支持 Esc、Android 返回手势和点击遮罩关闭；`footer` 插槽的按钮默认右对齐，作用域暴露 `close`。 |
| `AnriDrawer` | 从底部滑入的抽屉，通过 `v-model` 工作，不依赖特定屏幕断点；与 `AnriDialog` 共用同一套宿主，打开时锁定背景滚动、聚焦面板，Esc 关闭，多个弹层叠放时后打开的在上；可用 `panel-class` 覆盖面板样式。 |
| `AnriOverlay` | `AnriDialog`、`AnriDrawer`、`AnriLightbox` 共用的宿主：基于原生 `<dialog>` 的全屏遮罩，通过 `v-model` 控制开关，渲染在浏览器顶层，层级只取决于打开顺序；`close-on-backdrop` 控制点击遮罩是否关闭，`labelled-by` 指向提供可访问名称的元素。 |
| `AnriDropdown` | 面板渲染在浏览器顶层，不会被祖先的 `overflow` 裁剪；支持点击外部关闭、悬停打开、Esc 关闭并把焦点还给触发元素，以及 top 和 bottom 两个方向；靠近视口边缘时自动翻转；支持 `block` 占满父级宽度与 `match-trigger-width` 令面板至少与触发器等宽。 |
| `AnriSelect` | 基于 `AnriDropdown` 实现，未提供 `#trigger` 插槽时渲染与 `AnriInput` 对齐的表单选择框（提供 default、soft、filled、ghost 四种变体与 sm、md、lg 三种尺寸，支持 `placeholder`、`disabled`、`invalid`、`allow-clear` 与 `useAnriField` 属性透传，面板自动与触发器等宽）；选项支持图片、`hint`、`disabled` 与分组结构；支持 `searchable` 本地搜索过滤（可传 `filter-option` 自定义规则）与 `multiple` 多选模式（支持 `max-tag-count` 折叠）；展开后支持方向键、Home、End 与 Esc 键盘导航。 |
| `AnriSwitch` | 受控开关，通过 `v-model` 工作，提供 sm、md、lg 三种尺寸。 |
| `AnriRadioGroup` | 单选组，通过 `options` 与 `v-model` 工作，自动生成原生 radio 的分组名。 |
| `AnriPagination` | 提供 default 和 compact 两种布局；default 布局按组件自身宽度切换，不足 640px 时收窄省略，不足 400px 时降级为输入框，根元素需保持块级宽度。 |
| `AnriLoadMore` | 显示加载更多按钮，或显示没有更多内容的提示。 |
| `AnriSpinner` | 提供 sm、md、lg、xl 四种尺寸。 |
| `AnriProgress` | 圆角进度条，支持 sm、md、lg 尺寸与 primary、secondary、current 颜色；`indeterminate` 时显示不定态加载动画。 |
| `AnriTooltip` | 基于 floating-ui 实现，渲染在浏览器顶层，可以显示在模态对话框之上。 |
| `AnriImage` | 处理加载态、错误态和图片缓存，并可配置是否将 http 升级为 https。 |
| `AnriLightbox` | 依赖 `AnriUI` 注入的图片查看器状态；上一张、下一张用 View Transition 做带方向的滑动切换，引擎不支持或用户要求减弱动效时回退为淡入。 |
| `AnriToast` | 依赖 `AnriUI` 注入的消息状态，容器由 `AnriUI` 在首条消息出现时自动挂载到 body，模板里不需要再放 `<AnriToast />`；模态对话框打开期间，容器改挂到最上层的对话框内，消息保持可交互；在页面底部居中堆叠，最多同时显示 5 条；通过 `useToast` 的 `showToast` 触发，`duration` 传 0 常驻，悬停或聚焦时暂停倒计时；`close-label` 可覆盖关闭按钮文案。 |
| `AnriPrevNextNav` | 显示上一篇和下一篇导航。 |
| `AnriThemeToggle` | 受控组件，通过 `is-dark` 和 `toggle` 事件工作。 |
| `AnriLocaleSelect` | 受控组件，通过 `locales` 和 `v-model` 工作。 |
