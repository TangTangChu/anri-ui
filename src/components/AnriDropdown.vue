<template>
    <div
        ref="rootRef"
        class="relative"
        :class="props.block ? 'block w-full' : 'inline-block'"
        :style="anchored ? { anchorName } : undefined"
        @mouseenter="onMouseEnter"
        @mouseleave="onMouseLeave"
    >
        <slot
            name="trigger"
            :open="open"
            :close="close"
            :toggle="toggle"
            :isOpen="isOpen"
        />

        <div
            v-if="isOpen && openOnHover"
            class="absolute top-full left-0 right-0"
            :class="bridgeHeightClass"
            aria-hidden="true"
        ></div>

        <Transition v-bind="transitionClasses">
            <div
                v-if="isOpen"
                ref="panelRef"
                :class="panelClassList"
                :popover="anchored ? 'manual' : undefined"
                :data-placement="anchored ? props.placement : undefined"
                :data-align="anchored ? props.align : undefined"
                :data-match-width="
                    anchored && props.matchTriggerWidth && !props.widthClass
                        ? ''
                        : undefined
                "
                :style="anchored ? { positionAnchor: anchorName } : undefined"
                :role="panelRole"
            >
                <slot name="menu" :close="close" />
            </div>
        </Transition>
    </div>
</template>

<script lang="ts" setup>
import { computed, ref, useId, watch } from "vue";
import { useClickAway } from "../composables/useClickAway";
import { useOverlayLayer } from "../composables/useOverlayStack";

type Align = "left" | "right";
type Placement = "bottom" | "top";

const props = withDefaults(
    defineProps<{
        align?: Align;
        placement?: Placement;
        block?: boolean;
        matchTriggerWidth?: boolean;
        widthClass?: string;
        offsetClass?: string;
        panelClass?: string;
        panelRole?: string;
        transition?: boolean;
        openOnHover?: boolean;
        hoverCloseDelay?: number;
        bridgeHeightClass?: string;
    }>(),
    {
        align: "right",
        placement: "bottom",
        block: false,
        matchTriggerWidth: false,
        widthClass: "",
        offsetClass: "",
        panelClass: "",
        panelRole: "dialog",
        transition: true,
        openOnHover: false,
        hoverCloseDelay: 160,
        bridgeHeightClass: "h-2",
    },
);

const isOpen = defineModel<boolean>({ default: false });
const rootRef = ref<HTMLElement | null>(null);
const panelRef = ref<HTMLElement | null>(null);

const close = () => {
    isOpen.value = false;
};

const open = () => {
    isOpen.value = true;
};

const toggle = () => {
    isOpen.value = !isOpen.value;
};

let hoverCloseTimer: ReturnType<typeof setTimeout> | null = null;

const cancelHoverClose = () => {
    if (hoverCloseTimer) {
        clearTimeout(hoverCloseTimer);
        hoverCloseTimer = null;
    }
};

const scheduleHoverClose = () => {
    cancelHoverClose();
    hoverCloseTimer = setTimeout(() => {
        close();
        hoverCloseTimer = null;
    }, props.hoverCloseDelay);
};

const onMouseEnter = () => {
    cancelHoverClose();
    if (props.openOnHover) open();
};

const onMouseLeave = () => {
    if (!props.openOnHover) return;
    scheduleHoverClose();
};

let previouslyFocused: HTMLElement | null = null;
let closedByPointer = false;

useClickAway(
    rootRef,
    () => {
        closedByPointer = true;
        close();
    },
    {
        enabled: () => isOpen.value,
    },
);

/* 打开时记录焦点，关闭后还原；点击页面其他位置关闭时不改动焦点。 */
watch(isOpen, (open) => {
    if (typeof document === "undefined") return;

    if (open) {
        previouslyFocused = document.activeElement as HTMLElement | null;
        return;
    }

    const active = document.activeElement as HTMLElement | null;
    const focusKeptElsewhere =
        active !== null &&
        active !== document.body &&
        !panelRef.value?.contains(active);

    if (!closedByPointer && !focusKeptElsewhere) {
        previouslyFocused?.focus();
    }

    previouslyFocused = null;
    closedByPointer = false;
});

useOverlayLayer({
    active: () => isOpen.value,
    onEscape: close,
});

/* 同时支持 position-anchor 与 position-try-fallbacks 的引擎才进顶层，定位交给 CSS。 */
const anchored =
    typeof CSS !== "undefined" &&
    CSS.supports("position-anchor: --anri-dropdown") &&
    CSS.supports("position-try-fallbacks: flip-block");

/* 锚点名在全文档内必须唯一，多个实例同名时浏览器无法确定定位基准。 */
const anchorName = `--anri-dropdown-${useId()}`;

/* 节点插入后立即进入顶层：晚于这一帧的话，入场过渡会在 display: none 期间跑完。 */
watch(
    panelRef,
    (panel) => {
        if (anchored && panel) {
            panel.showPopover();
        }
    },
    { flush: "post" },
);

defineExpose({ panel: panelRef });

const POSITION_CLASS: Record<Placement, Record<Align, string>> = {
    bottom: {
        left: "top-full left-0",
        right: "top-full right-0",
    },
    top: {
        left: "bottom-full left-0",
        right: "bottom-full right-0",
    },
};

const ORIGIN_CLASS: Record<Placement, Record<Align, string>> = {
    bottom: {
        left: "origin-top-left",
        right: "origin-top-right",
    },
    top: {
        left: "origin-bottom-left",
        right: "origin-bottom-right",
    },
};

const transitionClasses = computed(() =>
    props.transition
        ? {
              enterActiveClass:
                  "transition-all motion-reduce:transition-none duration-200 ease-out",
              enterFromClass: "opacity-0 translate-y-2 scale-95",
              enterToClass: "opacity-100 translate-y-0 scale-100",
              leaveActiveClass:
                  "transition-all motion-reduce:transition-none duration-150 ease-in",
              leaveFromClass: "opacity-100 translate-y-0 scale-100",
              leaveToClass: "opacity-0 translate-y-2 scale-95",
          }
        : {},
);

const resolvedWidthClass = computed(() => {
    if (props.widthClass) return props.widthClass;
    if (props.matchTriggerWidth) return anchored ? "" : "min-w-full";
    return "w-56";
});

const panelClassList = computed(() => [
    "flex flex-col gap-1 rounded-xl bg-surface p-2 shadow-float backdrop-blur-md",
    ORIGIN_CLASS[props.placement][props.align],
    props.offsetClass || (props.placement === "top" ? "mb-3" : "mt-3"),
    resolvedWidthClass.value,
    props.panelClass,
    anchored
        ? "anri-dropdown-panel m-0 overflow-visible text-inherit"
        : `absolute z-50 ${POSITION_CLASS[props.placement][props.align]}`,
]);
</script>

<style scoped>
/* 面板位于顶层，包含块是视口；四个方向的翻转与间距交给锚点定位。 */
.anri-dropdown-panel {
    position: fixed;
    inset: auto;
    position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
}

.anri-dropdown-panel[data-placement="bottom"] {
    top: anchor(bottom);
}

.anri-dropdown-panel[data-placement="top"] {
    bottom: anchor(top);
}

.anri-dropdown-panel[data-align="right"] {
    right: anchor(right);
}

.anri-dropdown-panel[data-align="left"] {
    left: anchor(left);
}

.anri-dropdown-panel[data-match-width] {
    min-width: anchor-size(width);
}
</style>
