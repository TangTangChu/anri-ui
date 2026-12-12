<template>
    <TransitionGroup
        tag="div"
        name="selector-list"
        class="flex flex-wrap"
        :class="
            variant === 'text'
                ? 'justify-center items-center gap-x-1.5 sm:gap-x-2 gap-y-1 sm:gap-y-1.5 text-sm md:text-base px-2 sm:px-4 max-w-2xl mx-auto'
                : 'gap-2 md:gap-4'
        "
    >
        <div
            v-for="(option, index) in options"
            :key="option.value"
            class="flex items-center"
            :class="variant === 'text' ? 'gap-x-2' : ''"
        >
            <button
                class="transition-all motion-reduce:transition-none duration-200 outline-none"
                :class="[
                    baseClasses[variant],
                    stateClasses[variant][selectionState(option)],
                ]"
                @click="select(option.value)"
            >
                {{ option.label }}
            </button>
            <span
                v-if="variant === 'text' && index !== options.length - 1"
                class="text-on-background/20 select-none text-xs"
            >
                ·
            </span>
        </div>
    </TransitionGroup>
</template>

<script setup lang="ts">
type AnriSelectorVariant = "pill" | "text";
type SelectionState = "selected" | "idle";

withDefaults(
    defineProps<{
        options: { label: string; value: string | number }[];
        variant?: AnriSelectorVariant;
    }>(),
    {
        variant: "pill",
    },
);

const modelValue = defineModel<string | number>({ required: true });

const selectionState = (option: { value: string | number }): SelectionState =>
    modelValue.value === option.value ? "selected" : "idle";

const baseClasses: Record<AnriSelectorVariant, string> = {
    pill: "px-4 py-2 rounded-xl text-sm font-bold",
    text: "px-1 py-0.5",
};

const stateClasses: Record<
    AnriSelectorVariant,
    Record<SelectionState, string>
> = {
    pill: {
        selected:
            "bg-primary/10 text-primary forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
        idle: "text-on-background/60 hover:bg-on-background/10 hover:text-on-background focus:bg-on-background/10",
    },
    text: {
        selected: "text-primary font-bold forced-colors:underline",
        idle: "text-on-background/50 hover:text-on-background/80",
    },
};

const select = (value: string | number) => {
    modelValue.value = value;
};
</script>

<style scoped>
.selector-list-enter-active {
    transition: all 0.2s ease-out;
}

.selector-list-leave-active {
    transition: all 0.15s ease-in;
    position: absolute;
}

.selector-list-enter-from,
.selector-list-leave-to {
    opacity: 0;
    transform: scale(0.95);
}

.selector-list-move {
    transition: transform 0.3s ease;
}

@media (prefers-reduced-motion: reduce) {
    .selector-list-enter-active,
    .selector-list-leave-active,
    .selector-list-move {
        transition: none;
    }
}
</style>
