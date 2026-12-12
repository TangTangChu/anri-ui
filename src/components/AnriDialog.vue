<template>
    <AnriOverlay v-model="modelValue" :labelled-by="labelledBy">
        <div
            class="flex items-center justify-center p-4 sm:p-6 w-full h-full"
            @mousedown.self="handleBackdropClick"
        >
            <Transition
                enter-active-class="transition-all motion-reduce:transition-none duration-200 ease-out"
                enter-from-class="scale-95 opacity-0"
                enter-to-class="scale-100 opacity-100"
                leave-active-class="transition-all motion-reduce:transition-none duration-150 ease-in"
                leave-from-class="scale-100 opacity-100"
                leave-to-class="scale-95 opacity-0"
                appear
            >
                <div
                    v-if="modelValue"
                    ref="dialogRef"
                    class="relative w-full max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3rem)] bg-surface/90 backdrop-blur-md rounded-2xl overflow-hidden shadow-float text-on-background flex flex-col outline-none"
                    :class="[maxWidthClass]"
                    tabindex="-1"
                >
                    <button
                        v-if="showCloseButton"
                        type="button"
                        class="absolute top-4 right-4 z-10 p-2 rounded-xl text-on-background/50 hover:bg-on-background/5 hover:text-on-background transition-all motion-reduce:transition-none duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-background/5"
                        :aria-label="closeText"
                        @click="close"
                    >
                        <XMarkIcon class="w-5 h-5" />
                    </button>

                    <div class="min-h-0 overflow-y-auto overscroll-contain">
                        <slot></slot>
                    </div>

                    <footer
                        v-if="$slots.footer"
                        class="flex shrink-0 items-center justify-end gap-3 px-6 pb-6 pt-4"
                    >
                        <slot name="footer" :close="close" />
                    </footer>
                </div>
            </Transition>
        </div>
    </AnriOverlay>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { XMarkIcon } from "@heroicons/vue/24/outline";
import AnriOverlay from "./AnriOverlay.vue";
import { useAnriLabels } from "../composables/useAnriLabels";
import { useOverlayLayer } from "../composables/useOverlayStack";

const modelValue = defineModel<boolean>({ default: false });

const props = withDefaults(
    defineProps<{
        showCloseButton?: boolean;
        closeOnBackdrop?: boolean;
        maxWidth?:
            | "sm"
            | "md"
            | "lg"
            | "xl"
            | "2xl"
            | "3xl"
            | "4xl"
            | "5xl";
        labelledBy?: string;
        closeLabel?: string;
    }>(),
    {
        showCloseButton: true,
        closeOnBackdrop: true,
        maxWidth: "md",
    },
);

const injectedLabels = useAnriLabels();

const closeText = computed(
    () => props.closeLabel ?? injectedLabels?.value?.close ?? "Close",
);

const emit = defineEmits<{
    (e: "close"): void;
}>();

const maxWidthClass = computed(() => {
    const map: Record<string, string> = {
        sm: "max-w-sm",
        md: "max-w-md",
        lg: "max-w-lg",
        xl: "max-w-xl",
        "2xl": "max-w-2xl",
        "3xl": "max-w-3xl",
        "4xl": "max-w-4xl",
        "5xl": "max-w-5xl",
    };
    return map[props.maxWidth] || "max-w-md";
});

const dialogRef = ref<HTMLDivElement | null>(null);

const close = () => {
    modelValue.value = false;
    emit("close");
};

const handleBackdropClick = () => {
    if (props.closeOnBackdrop) {
        close();
    }
};

useOverlayLayer({
    active: () => modelValue.value,
    onEscape: close,
    container: () => dialogRef.value,
    trapFocus: true,
});

watch(modelValue, (isOpen) => {
    if (!isOpen) return;
    nextTick(() => {
        dialogRef.value?.focus();
    });
});
</script>
