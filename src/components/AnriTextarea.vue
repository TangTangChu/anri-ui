<template>
    <textarea
        :rows="4"
        v-bind="$attrs"
        :value="modelValue"
        :disabled="props.disabled"
        :placeholder="props.placeholder"
        class="w-full resize-y rounded-xl border-2 font-bold text-on-background outline-none transition-all motion-reduce:transition-none duration-200 ease-out placeholder:text-on-background/30"
        :class="[
            sizeClasses[props.size],
            stateClasses,
            props.autoSize ? 'field-sizing-content' : '',
            props.disabled
                ? 'opacity-50 cursor-not-allowed'
                : 'cursor-text',
        ]"
        @input="onInput"
        @compositionstart="onCompositionStart"
        @compositionend="onCompositionEnd"
        @change="onChange"
        @focus="$emit('focus', $event)"
        @blur="$emit('blur', $event)"
    />
</template>

<script setup lang="ts">
import { computed } from "vue";

type AnriTextareaVariant = "default" | "soft" | "filled" | "ghost";
type AnriTextareaSize = "sm" | "md" | "lg";

defineOptions({
    inheritAttrs: false,
});

const props = withDefaults(
    defineProps<{
        variant?: AnriTextareaVariant;
        size?: AnriTextareaSize;
        placeholder?: string;
        disabled?: boolean;
        invalid?: boolean;
        /** 高度随内容增长，rows 不决定高度，下限用 min-h-*、上限用 max-h-* 限定。 */
        autoSize?: boolean;
    }>(),
    {
        variant: "default",
        size: "md",
        placeholder: "",
        disabled: false,
        invalid: false,
        autoSize: false,
    },
);

const modelValue = defineModel<string>({ default: "" });

const emit = defineEmits<{
    (e: "change", value: string): void;
    (e: "focus", event: FocusEvent): void;
    (e: "blur", event: FocusEvent): void;
}>();

let isComposing = false;

const sizeClasses: Record<AnriTextareaSize, string> = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    lg: "px-5 py-2.5 text-base",
};

const variantClasses: Record<AnriTextareaVariant, string> = {
    default:
        "border-transparent bg-on-background/5 text-on-background hover:bg-on-background/10 focus:bg-on-background/10 focus:outline-none focus:ring-2 focus:ring-on-background/10",
    soft: "border-transparent bg-surface/70 hover:bg-on-background/10 focus:bg-on-background/10 focus:ring-2 focus:ring-on-background/10",
    filled:
        "border-transparent bg-surface-container hover:bg-on-background/10 focus:bg-on-background/10 focus:ring-2 focus:ring-on-background/10",
    ghost: "border-transparent bg-transparent hover:bg-on-background/5 focus:bg-on-background/5 focus:ring-2 focus:ring-on-background/5",
};

/* 错误态仅替换 ring 与底色，档位与常规态一致；ring 透明度跟随聚焦底色。 */
const invalidVariantClasses: Record<AnriTextareaVariant, string> = {
    default:
        "border-transparent bg-error/5 hover:bg-error/10 focus:bg-error/10 focus:outline-none focus:ring-2 focus:ring-error/5",
    soft: "border-transparent bg-error/5 hover:bg-error/10 focus:bg-error/10 focus:outline-none focus:ring-2 focus:ring-error/5",
    filled:
        "border-transparent bg-error/5 hover:bg-error/10 focus:bg-error/10 focus:outline-none focus:ring-2 focus:ring-error/5",
    ghost: "border-transparent bg-transparent hover:bg-error/5 focus:bg-error/5 focus:outline-none focus:ring-2 focus:ring-error/5",
};

const stateClasses = computed(() =>
    props.invalid
        ? invalidVariantClasses[props.variant]
        : variantClasses[props.variant],
);

const onCompositionStart = () => {
    isComposing = true;
};

const onCompositionEnd = (event: CompositionEvent) => {
    isComposing = false;
    const target = event.target as HTMLTextAreaElement;
    modelValue.value = target.value;
};

const onInput = (event: Event) => {
    if (isComposing) return;
    const target = event.target as HTMLTextAreaElement;
    modelValue.value = target.value;
};

const onChange = (event: Event) => {
    const target = event.target as HTMLTextAreaElement;
    emit("change", target.value);
};
</script>
