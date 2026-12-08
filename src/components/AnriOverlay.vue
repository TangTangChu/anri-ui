<template>
    <Teleport to="body">
        <Transition
            enter-active-class="transition-opacity duration-200 ease-out"
            enter-from-class="opacity-0"
            enter-to-class="opacity-100"
            leave-active-class="transition-opacity duration-150 ease-in"
            leave-from-class="opacity-100"
            leave-to-class="opacity-0"
        >
            <div
                v-if="modelValue"
                class="fixed inset-0 bg-surface/50 backdrop-blur-[2px]"
                :style="{ zIndex: props.zIndex }"
                @mousedown.self="handleBackdropClick"
            >
                <slot />
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { useScrollLock } from "../composables/useScrollLock";

const props = withDefaults(
    defineProps<{
        modelValue: boolean;
        closeOnBackdrop?: boolean;
        /** 遮罩层级，接受任意数值；用内联 style 写入，不受 Tailwind 类名限制。 */
        zIndex?: number;
    }>(),
    {
        closeOnBackdrop: true,
        zIndex: 100,
    },
);

const emit = defineEmits<{
    (e: "update:modelValue", value: boolean): void;
}>();

const handleBackdropClick = () => {
    if (props.closeOnBackdrop) {
        emit("update:modelValue", false);
    }
};

useScrollLock(() => props.modelValue);
</script>
