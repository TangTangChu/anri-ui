<template>
    <Teleport :to="topModalDialog ?? 'body'">
        <div
            class="pointer-events-none fixed inset-x-0 bottom-0 z-[110] flex max-h-[calc(100dvh-2rem)] flex-col items-center gap-2 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        >
            <TransitionGroup
                enter-active-class="transition-all motion-reduce:transition-none duration-200 ease-out"
                enter-from-class="translate-y-2 scale-95 opacity-0"
                enter-to-class="translate-y-0 scale-100 opacity-100"
                leave-active-class="transition-all motion-reduce:transition-none duration-150 ease-in"
                leave-from-class="scale-100 opacity-100"
                leave-to-class="scale-95 opacity-0"
                move-class="transition-all motion-reduce:transition-none duration-200 ease-out"
            >
                <div
                    v-for="toast in toasts"
                    :key="toast.id"
                    :role="roles[toast.type]"
                    class="pointer-events-auto flex max-w-[min(100%,24rem)] items-center gap-2.5 rounded-xl bg-surface py-3 pl-4 pr-2 text-sm text-on-background shadow-float"
                    @mouseenter="pauseToast(toast.id)"
                    @mouseleave="resumeToast(toast.id)"
                    @focusin="pauseToast(toast.id)"
                    @focusout="resumeToast(toast.id)"
                >
                    <component
                        :is="icons[toast.type]"
                        class="h-5 w-5 shrink-0"
                        :class="iconColorClasses[toast.type]"
                        aria-hidden="true"
                    />
                    <span class="min-w-0 break-words">{{ toast.message }}</span>
                    <button
                        type="button"
                        class="-mr-1 ml-1 shrink-0 cursor-pointer rounded-lg p-2 text-on-background/40 transition-colors motion-reduce:transition-none duration-200 ease-out hover:bg-on-background/5 hover:text-on-background/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-background/5"
                        :aria-label="closeText"
                        @click="dismissToast(toast.id)"
                    >
                        <XMarkIcon class="h-4 w-4" aria-hidden="true" />
                    </button>
                </div>
            </TransitionGroup>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed } from "vue";
import type { Component } from "vue";
import {
    ChatBubbleLeftEllipsisIcon,
    CheckCircleIcon,
    ExclamationTriangleIcon,
    InformationCircleIcon,
    XCircleIcon,
    XMarkIcon,
} from "@heroicons/vue/24/outline";
import { useAnriLabels } from "../composables/useAnriLabels";
import { topModalDialog } from "../composables/useModalDialog";
import { useToast } from "../composables/useToast";
import type { AnriToastType } from "../types";

const props = defineProps<{
    /** 关闭按钮的无障碍文案，优先级高于全局 labels。 */
    closeLabel?: string;
}>();

const { toasts, dismissToast, pauseToast, resumeToast } = useToast();

const injectedLabels = useAnriLabels();

const closeText = computed(
    () => props.closeLabel ?? injectedLabels?.value?.close ?? "Close",
);

const icons: Record<AnriToastType, Component> = {
    info: InformationCircleIcon,
    succ: CheckCircleIcon,
    warn: ExclamationTriangleIcon,
    error: XCircleIcon,
    plain: ChatBubbleLeftEllipsisIcon,
};

/* 消息类型决定读屏播报的紧急程度：error 立即播报，其余排队播报。 */
const roles: Record<AnriToastType, "status" | "alert"> = {
    info: "status",
    succ: "status",
    warn: "status",
    error: "alert",
    plain: "status",
};

/* 语义色统一由 styles/theme.css 的 success、warning、error token 提供。 */
const iconColorClasses: Record<AnriToastType, string> = {
    info: "text-secondary",
    succ: "text-success",
    warn: "text-warning",
    error: "text-error",
    plain: "text-on-background/60",
};
</script>
