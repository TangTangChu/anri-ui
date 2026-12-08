<script setup lang="ts">
import { nextTick, ref, watch } from "vue";
import AnriDropdown from "./AnriDropdown.vue";
import AnriImage from "./AnriImage.vue";
import { useRovingFocus } from "../composables/useRovingFocus";
import type { AnriSelectOption } from "../types";

const props = withDefaults(
    defineProps<{
        modelValue: string | number;
        options: AnriSelectOption[];
        align?: "left" | "right";
        placement?: "bottom" | "top";
        widthClass?: string;
        panelClass?: string;
    }>(),
    {
        align: "right",
        placement: "bottom",
        widthClass: "w-56",
        panelClass: "",
    },
);

const emit = defineEmits<{
    (e: "update:modelValue", value: string | number): void;
}>();

const isOpen = ref(false);
const dropdownRef = ref<InstanceType<typeof AnriDropdown> | null>(null);

const { focusIndex } = useRovingFocus({
    container: () => dropdownRef.value?.panel ?? null,
});

/* 展开后把焦点放到当前选项上，方向键从这里开始移动；Esc 关闭后焦点回到触发按钮。 */
watch(isOpen, async (open) => {
    if (!open) return;

    await nextTick();
    const index = props.options.findIndex(
        (option) => option.value === props.modelValue,
    );
    focusIndex(Math.max(index, 0));
});

const select = (value: string | number, close: () => void): void => {
    emit("update:modelValue", value);
    close();
};
</script>

<template>
    <AnriDropdown
        ref="dropdownRef"
        v-model="isOpen"
        :align="align"
        :placement="placement"
        :width-class="widthClass"
        :panel-class="panelClass"
        panel-role="listbox"
    >
        <template #trigger="{ toggle, isOpen: open }">
            <slot name="trigger" :toggle="toggle" :isOpen="open" />
        </template>

        <template #menu="{ close }">
            <button
                v-for="option in options"
                :key="option.value"
                type="button"
                role="option"
                tabindex="-1"
                :aria-selected="option.value === modelValue"
                class="group flex w-full cursor-pointer items-center gap-3 rounded-lg px-1 py-1.5 text-left transition-colors duration-150"
                :class="
                    option.value === modelValue
                        ? 'bg-primary/10'
                        : 'hover:bg-on-background/5'
                "
                @click="select(option.value, close)"
            >
                <div v-if="option.image" class="w-8 h-8 shrink-0">
                    <AnriImage
                        :src="option.image"
                        img-class="object-cover rounded-lg"
                        spinner-size="sm"
                        :w-full="true"
                        :h-full="true"
                        loading="lazy"
                    />
                </div>
                <div class="flex flex-col min-w-0 flex-1">
                    <span
                        class="text-sm font-bold line-clamp-1 group-hover:text-primary transition-colors"
                        :class="
                            option.value === modelValue
                                ? 'text-primary'
                                : 'text-on-background'
                        "
                    >
                        {{ option.label }}
                    </span>
                </div>
                <span
                    v-if="option.hint"
                    class="shrink-0 whitespace-nowrap text-xs text-on-background/50"
                >
                    {{ option.hint }}
                </span>
            </button>
        </template>
    </AnriDropdown>
</template>
