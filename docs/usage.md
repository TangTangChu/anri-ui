# 使用说明

## Vue 项目

```ts
import { createApp } from "vue";
import { AnriUI } from "anri-ui";
import "anri-ui/style.css";
import App from "./App.vue";

createApp(App).use(AnriUI).mount("#app");
```

组件按需导入：

```vue
<script setup lang="ts">
import { AnriButton, AnriDialog } from "anri-ui";
</script>

<template>
    <AnriButton>Click</AnriButton>
</template>
```

组件库声明了 `"sideEffects": false`，未使用的组件与 composable 在打包时会被摇树移除。请始终使用具名导入，避免 `import *` 写法。

`AnriUI` 为图片查看器（`AnriLightbox` / `useImageViewer`）与消息提示（`AnriToast` / `useToast`）注入应用级状态。状态按 Vue 应用隔离；SSR 下按请求隔离。

消息容器由 `AnriUI` 在首条消息出现时挂载到 `body`，模板里不需要再放 `<AnriToast />`。

包安装到 `node_modules` 后，Vite 默认会预构建依赖。需要在配置中排除该包：

```ts
export default defineConfig({
    optimizeDeps: {
        exclude: ["anri-ui"],
    },
    ssr: {
        noExternal: ["anri-ui"],
    },
    resolve: {
        dedupe: ["vue"],
    },
});
```

## Nuxt 项目

```ts
// nuxt.config.ts
export default defineNuxtConfig({
    modules: ["anri-ui/nuxt"],
});
```

module 负责以下配置：

- 将 `anri-ui` 加入 `build.transpile`；
- 将 `src/components` 注册为自动导入组件；
- 将 `src/composables` 注册为自动导入的 composable；
- 注入 `AnriUI` 插件。

样式需要在应用的 CSS 入口中引入：

```css
@import "tailwindcss";
@import "anri-ui/style.css";
```

通过 `nuxt.options.css` 单独注入时，Tailwind 不会处理 `@theme` 和 `@source`。

## Tailwind token 契约

组件使用以下 Tailwind 颜色工具类：

`primary`、`on-primary`、`secondary`、`background`、`on-background`、`surface`、`on-surface`、`surface-container`、`success`、`warning`、`warning-container`、`error`

使用方需要在 `:root` 和 `.dark` 中定义这些变量：

```css
@import "tailwindcss";
@import "anri-ui/style.css";

:root {
    --primary: #ff8fa3;
    --on-primary: #ffffff;
    --secondary: #74d2fc;
    --background: #ffffff;
    --on-background: #333333;
    --surface: #fcfcfc;
    --on-surface: #333333;
    --surface-container: #f0f0f0;
    --success: #4cd48a;
    --warning: oklch(64.6% 0.222 41.116);
    --warning-container: oklch(70.5% 0.213 47.604);
    --error: #fe728a;
}

.dark {
    --primary: #d94b68;
    --on-primary: #ffffff;
    --secondary: #3898c6;
    --background: #1c1a1b;
    --on-background: #f4f0f1;
    --surface: #262325;
    --on-surface: #f4f0f1;
    --surface-container: #2f2c2d;
    --success: #4cc785;
    --warning: oklch(75% 0.183 55.934);
    --error: #ea647a;
}
```

包内的 `styles/theme.css` 提供 `@theme` 映射和 `@source "../src/components"`，应用只负责提供变量值。

`warning` 与 `warning-container` 是同一提示色的两级：`AnriAlert` 的 warn 背景色为 `--warning-container`，图标与文字色为 `--warning`。背景色在明暗两种模式下通常一致，只写在 `:root` 即可；暗色需要不同取值时再于 `.dark` 覆盖。

浮动层（Dialog、Tooltip、Toast、Dropdown）只有一档阴影 `shadow-float`（`0 2px 16px 0 rgba(113, 93, 84, 0.06)`），覆盖 `--shadow-float` 即可整体替换。`AnriOverlay` 的 `z-index` 接受任意数值，直接写到内联 style，不受 Tailwind 类名限制。

若 Tailwind 未扫描到包内组件，可在应用的 CSS 中补充：

```css
@source "../../node_modules/anri-ui/src/components";
```

## 文案

组件不依赖 vue-i18n，默认使用内置英文文案。文案可以全局提供，也可以在单个组件上覆盖。

### 全局 labels

| 字段 | 使用位置 |
| --- | --- |
| `close` | Dialog、Drawer、Lightbox、Toast |
| `clear` | Input 清空 action |
| `search` | Input 搜索 action |
| `loading` | Spinner、LoadMore |
| `pagination` | Pagination |
| `loadMore` | LoadMore |
| `prevNext` | PrevNextNav |
| `lightbox` | Lightbox |
| `switchLanguage` | LocaleSelect |
| `toggleTheme` | ThemeToggle |

在应用根组件调用一次 `provideAnriLabels`：

```vue
<script setup lang="ts">
import { provideAnriLabels } from "anri-ui";

provideAnriLabels({
    close: "关闭",
    loading: "加载中...",
    pagination: {
        nav: "分页导航",
        prev: "上一页",
        next: "下一页",
        page: (page) => `第 ${page} 页`,
    },
    loadMore: {
        loadMore: "加载更多",
        noMore: "没有更多",
    },
    prevNext: {
        nav: "上下篇导航",
        prev: "上一篇",
        next: "下一篇",
    },
    lightbox: {
        prev: "上一张",
        next: "下一张",
        zoom: "滚轮缩放",
        pan: "滚轮上下滑动",
    },
    switchLanguage: "切换语言",
    toggleTheme: "切换主题",
});
</script>
```

使用 i18n 时，用 `computed` 包起来，并把值换成 `t()`。key 由应用自己定义：

```ts
const { t } = useI18n();

provideAnriLabels(
    computed(() => ({
        close: t("ui.close"),
        loading: t("ui.loading"),
        pagination: {
            nav: t("ui.pagination.nav"),
            prev: t("ui.pagination.prev"),
            next: t("ui.pagination.next"),
            page: (page) => t("ui.pagination.page", { page }),
        },
        // ...
    })),
);
```

组件取值顺序是 props、全局 labels、内置默认值。局部需要不同文案时，继续传组件的 `labels`，或 `close-label` 这类单点属性。

`provideAnriLabels` 使用 Vue 的 `provide`，必须在 setup 中调用。Nuxt 在 `app.vue` 的 setup 中调用一次即可。

### 局部覆盖

```vue
<AnriPagination
    :labels="{
        nav: '分页导航',
        prev: '上一页',
        next: '下一页',
        page: (page) => `第 ${page} 页`,
    }"
/>
```

## 组合式函数

### useOverlayLayer

把弹层注册进全局层栈，同一个应用里只有最后打开的一层会收到 Esc 与其他按键：

```ts
useOverlayLayer({
    active: () => isOpen.value,
    onEscape: close,
    onKeydown: (event) => {
        // 方向键一类的层内导航
    },
});
```

Dialog、Drawer、Lightbox、Dropdown 已经内置。自定义浮层接入后即可获得「Esc 只关闭最上面一层」的行为。

### useScrollLock

打开期间锁定 body 滚动，多个浮层同时打开时按引用计数释放：

```ts
useScrollLock(() => props.show);
```

### useAnriField

生成字段 id 与 aria 关联，让 label、错误文案与输入框建立对应关系：

```vue
<script setup lang="ts">
import { ref } from "vue";
import { AnriInput, useAnriField } from "anri-ui";

const name = ref("");
const nameError = ref("");
const nameField = useAnriField({
    invalid: () => nameError.value !== "",
    message: () => nameError.value,
});
</script>

<template>
    <label :for="nameField.id">昵称</label>
    <AnriInput
        v-model="name"
        v-bind="nameField.attrs"
        :invalid="nameField.invalid"
    />
    <p v-if="nameField.hasMessage" :id="nameField.messageId" class="text-error">
        {{ nameError }}
    </p>
</template>
```

`nameField.attrs` 包含 `id`、`aria-describedby`、`aria-invalid`；输入框的 `invalid` 负责错误态配色。

### useRovingFocus

方向键、Home、End 在容器内的选项之间移动焦点，默认取未禁用的 `role="option"`：

```ts
const { focusIndex } = useRovingFocus({
    container: () => panelRef.value,
});
```

`AnriSelect` 用它做选项键盘导航，自定义 listbox 可以复用同一套逻辑。

### useGamepadNavigation

接入手柄后，方向键与左摇杆移动焦点，A 触发当前元素，B 关闭最上层弹层：

```ts
useGamepadNavigation({ haptics: true });
```

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `repeatDelay` | 400 | 按住方向键后，开始重复之前的等待（毫秒） |
| `repeatInterval` | 110 | 按住方向键时的重复间隔（毫秒） |
| `deadzone` | 0.5 | 摇杆死区，低于该值的位移视为未推动 |
| `haptics` | false | 确认与返回时触发手柄震动 |

移动范围优先取最上层弹层的容器，Dialog、Drawer、Lightbox 已经声明容器，没有弹层时取整个文档。`role="listbox"`、`role="menu"`、`role="radiogroup"` 内部按 DOM 顺序移动，其余按元素在屏幕上的位置做空间选点。按键布局取 W3C 标准手柄：0 为 A、1 为 B、12 至 15 为方向键。

返回值为 `{ connected, gamepadId, stop }`，可用于显示接入状态或主动停止轮询；组件卸载时会自动停止。
