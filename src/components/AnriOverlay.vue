<template>
    <Teleport to="body">
        <Transition
            name="anri-overlay"
            appear
            @before-leave="releaseDialog"
            @after-leave="restoreFocus"
        >
            <dialog
                v-if="modelValue"
                ref="dialogRef"
                class="anri-overlay fixed inset-0 m-0 h-full w-full max-h-none max-w-none overflow-hidden border-0 bg-surface/50 p-0 text-inherit backdrop-blur-[2px]"
                :aria-labelledby="labelledBy"
                @cancel="onCancel"
                @close="onNativeClose"
                @mousedown.self="handleBackdropClick"
            >
                <slot />
            </dialog>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { registerModalDialog } from "../composables/useModalDialog";
import { dismissTopLayer } from "../composables/useOverlayStack";
import { useScrollLock } from "../composables/useScrollLock";

const props = withDefaults(
    defineProps<{
        closeOnBackdrop?: boolean;
        /** 对话框可访问名称的来源元素 id，由 dialog 元素引用。 */
        labelledBy?: string;
    }>(),
    {
        closeOnBackdrop: true,
    },
);

const modelValue = defineModel<boolean>({ default: false });

const dialogRef = ref<HTMLDialogElement | null>(null);
let previouslyFocused: HTMLElement | null = null;
let unregisterDialog: (() => void) | null = null;

/* 节点插入后立即进入顶层：晚于这一帧的话，入场过渡会在 display: none 期间跑完。 */
watch(
    dialogRef,
    (dialog) => {
        if (!dialog) {
            unregisterDialog?.();
            unregisterDialog = null;
            return;
        }
        previouslyFocused = document.activeElement as HTMLElement | null;
        unregisterDialog = registerModalDialog(dialog);
        dialog.showModal();
    },
    { flush: "post" },
);

const releaseDialog = (): void => {
    unregisterDialog?.();
    unregisterDialog = null;
};

const restoreFocus = (): void => {
    if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
    }
    previouslyFocused = null;
};

const handleBackdropClick = (): void => {
    if (props.closeOnBackdrop) {
        modelValue.value = false;
    }
};

/* 关闭请求不只来自键盘（Android 返回手势不触发 keydown），交给层栈决定先关哪一层。 */
const onCancel = (event: Event): void => {
    event.preventDefault();
    if (!dismissTopLayer()) {
        modelValue.value = false;
    }
};

const onNativeClose = (): void => {
    modelValue.value = false;
};

useScrollLock(() => modelValue.value);
</script>

<style scoped>
/* UA 会给原生遮罩配色，清掉之后压暗与模糊由 dialog 自身承担，才能沿用主题 token。 */
.anri-overlay::backdrop {
    background: transparent;
}

.anri-overlay-enter-active,
.anri-overlay-leave-active {
    transition: opacity 0.2s ease-out;
}

.anri-overlay-leave-active {
    transition-duration: 0.15s;
    transition-timing-function: ease-in;
}

.anri-overlay-enter-from,
.anri-overlay-leave-to {
    opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
    .anri-overlay-enter-active,
    .anri-overlay-leave-active {
        transition: none;
    }
}
</style>
