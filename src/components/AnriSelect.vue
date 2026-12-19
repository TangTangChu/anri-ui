<script
    setup
    lang="ts"
    generic="V extends AnriSelectModelValue = AnriSelectValue"
>
import { computed, nextTick, ref, useAttrs, useId, useSlots, watch } from "vue";
import {
    ChevronDownIcon,
    MagnifyingGlassIcon,
    XMarkIcon,
} from "@heroicons/vue/24/outline";
import { CheckIcon } from "@heroicons/vue/20/solid";
import AnriDropdown from "./AnriDropdown.vue";
import AnriImage from "./AnriImage.vue";
import { useAnriLabels } from "../composables/useAnriLabels";
import { useRovingFocus } from "../composables/useRovingFocus";
import type {
    AnriSelectItem,
    AnriSelectLabels,
    AnriSelectModelValue,
    AnriSelectOption,
    AnriSelectOptionGroup,
    AnriSelectValue,
} from "../types";

type AnriSelectVariant = "default" | "soft" | "filled" | "ghost";
type AnriSelectSize = "sm" | "md" | "lg";
type SelectionState = "selected" | "idle";

interface RenderSection {
    key: string;
    groupLabel?: string;
    labelId?: string;
    options: AnriSelectOption[];
}

defineOptions({
    inheritAttrs: false,
});

const props = withDefaults(
    defineProps<{
        options: AnriSelectItem[];
        align?: "left" | "right";
        placement?: "bottom" | "top";
        widthClass?: string;
        panelClass?: string;
        variant?: AnriSelectVariant;
        size?: AnriSelectSize;
        placeholder?: string;
        disabled?: boolean;
        invalid?: boolean;
        allowClear?: boolean;
        clearLabel?: string;
        searchable?: boolean;
        searchPlaceholder?: string;
        filterOption?: (option: AnriSelectOption, query: string) => boolean;
        multiple?: boolean;
        maxTagCount?: number;
        labels?: AnriSelectLabels;
    }>(),
    {
        placement: "bottom",
        widthClass: "",
        panelClass: "",
        variant: "default",
        size: "md",
        placeholder: "",
        disabled: false,
        invalid: false,
        allowClear: false,
        searchable: false,
        multiple: false,
    },
);

const modelValue = defineModel<V>({ required: true });

const emit = defineEmits<{
    (e: "change", value: V): void;
    (e: "clear"): void;
}>();

const slots = useSlots();
const attrs = useAttrs();
const injectedLabels = useAnriLabels();

const baseId = useId();
const listboxId = `${baseId}-listbox`;

const isOpen = ref(false);
const searchQuery = ref("");
const listRef = ref<HTMLElement | null>(null);
const searchInputRef = ref<HTMLInputElement | null>(null);

let isComposing = false;

const hasCustomTrigger = computed(() => Boolean(slots.trigger));
const resolvedAlign = computed(
    () => props.align ?? (hasCustomTrigger.value ? "right" : "left"),
);

const rootAttrs = computed(() => {
    const result: Record<string, unknown> = {};
    if ("class" in attrs) result.class = attrs.class;
    if ("style" in attrs) result.style = attrs.style;
    return result;
});

const triggerAttrs = computed(() => {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(attrs)) {
        if (key === "class" || key === "style") continue;
        result[key] = value;
    }
    return result;
});

const isOptionGroup = (item: AnriSelectItem): item is AnriSelectOptionGroup =>
    "options" in item;

const allOptions = computed<AnriSelectOption[]>(() => {
    const result: AnriSelectOption[] = [];
    for (const item of props.options) {
        if (isOptionGroup(item)) {
            result.push(...item.options);
        } else {
            result.push(item);
        }
    }
    return result;
});

const optionMap = computed(() => {
    const map = new Map<AnriSelectValue, AnriSelectOption>();
    for (const option of allOptions.value) {
        map.set(option.value, option);
    }
    return map;
});

const defaultFilter = (option: AnriSelectOption, query: string): boolean => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return true;
    if (option.label.toLowerCase().includes(normalized)) return true;
    if (option.hint?.toLowerCase().includes(normalized)) return true;
    return false;
};

const renderSections = computed<RenderSection[]>(() => {
    const query = props.searchable ? searchQuery.value : "";
    const matcher = props.filterOption ?? defaultFilter;
    const match = (option: AnriSelectOption): boolean =>
        query.trim() === "" || matcher(option, query);

    const sections: RenderSection[] = [];
    let looseOptions: AnriSelectOption[] = [];
    let sectionIndex = 0;

    const flushLoose = (): void => {
        if (looseOptions.length === 0) return;
        sections.push({
            key: `loose-${sectionIndex}`,
            options: looseOptions,
        });
        sectionIndex += 1;
        looseOptions = [];
    };

    for (const item of props.options) {
        if (isOptionGroup(item)) {
            flushLoose();
            const matched = item.options.filter(match);
            if (matched.length > 0) {
                sections.push({
                    key: `group-${sectionIndex}-${item.label}`,
                    groupLabel: item.label,
                    labelId: `${baseId}-group-${sectionIndex}`,
                    options: matched,
                });
                sectionIndex += 1;
            }
        } else if (match(item)) {
            looseOptions.push(item);
        }
    }

    flushLoose();
    return sections;
});

const visibleEnabledOptions = computed<AnriSelectOption[]>(() => {
    const result: AnriSelectOption[] = [];
    for (const section of renderSections.value) {
        for (const option of section.options) {
            if (!option.disabled) result.push(option);
        }
    }
    return result;
});

const selectedValues = computed<AnriSelectValue[]>(() => {
    const raw = modelValue.value;
    if (props.multiple) {
        return Array.isArray(raw) ? raw : [];
    }
    if (raw === null || raw === undefined || Array.isArray(raw)) return [];
    if (raw === "" && !optionMap.value.has("")) return [];
    return [raw];
});

const selectedOptions = computed<AnriSelectOption[]>(() => {
    const result: AnriSelectOption[] = [];
    for (const value of selectedValues.value) {
        const option = optionMap.value.get(value);
        if (option) result.push(option);
    }
    return result;
});

const selectedSingleOption = computed<AnriSelectOption | undefined>(
    () => selectedOptions.value[0],
);

const triggerSelected = computed<
    AnriSelectOption | AnriSelectOption[] | undefined
>(() =>
    props.multiple ? selectedOptions.value : selectedSingleOption.value,
);

const hasSelection = computed(() => selectedValues.value.length > 0);

const showClear = computed(
    () => props.allowClear && !props.disabled && hasSelection.value,
);

const visibleSelectedTags = computed(() => {
    if (!props.multiple) return [];
    if (props.maxTagCount !== undefined && props.maxTagCount >= 0) {
        return selectedOptions.value.slice(0, props.maxTagCount);
    }
    return selectedOptions.value;
});

const hiddenTagCount = computed(() => {
    if (!props.multiple) return 0;
    return Math.max(
        0,
        selectedOptions.value.length - visibleSelectedTags.value.length,
    );
});

const clearText = computed(
    () => props.clearLabel ?? injectedLabels?.value?.clear ?? "Clear",
);

const searchPlaceholderText = computed(
    () =>
        props.searchPlaceholder ??
        props.labels?.searchPlaceholder ??
        injectedLabels?.value?.select?.searchPlaceholder ??
        injectedLabels?.value?.search ??
        "Search...",
);

const emptyText = computed(
    () =>
        props.labels?.empty ??
        injectedLabels?.value?.select?.empty ??
        "No options",
);

const removeTagText = (label: string): string =>
    props.labels?.removeTag?.(label) ??
    injectedLabels?.value?.select?.removeTag?.(label) ??
    `Remove ${label}`;

const accessibleSummaryText = computed(() => {
    if (props.multiple) {
        if (selectedOptions.value.length > 0) {
            return selectedOptions.value.map((item) => item.label).join(", ");
        }
        return props.placeholder;
    }
    if (selectedSingleOption.value) return selectedSingleOption.value.label;
    if (hasSelection.value) return String(selectedValues.value[0]);
    return props.placeholder;
});

const isSelected = (value: AnriSelectValue): boolean =>
    selectedValues.value.includes(value);

const selectionState = (option: AnriSelectOption): SelectionState =>
    isSelected(option.value) ? "selected" : "idle";

const { focusIndex } = useRovingFocus({
    container: () => listRef.value,
});

const openDropdown = (): void => {
    if (props.disabled) return;
    isOpen.value = true;
};

const closeDropdown = (): void => {
    isOpen.value = false;
};

const toggleDropdown = (): void => {
    if (props.disabled) return;
    isOpen.value = !isOpen.value;
};

watch(
    () => props.disabled,
    (disabled) => {
        if (disabled) isOpen.value = false;
    },
);

watch(searchQuery, () => {
    if (listRef.value) listRef.value.scrollTop = 0;
});

/* 展开后按模式定位焦点：开启搜索时聚焦输入框，否则聚焦当前选中项；关闭时重置检索词。 */
watch(isOpen, async (open) => {
    if (!open) {
        searchQuery.value = "";
        return;
    }

    await nextTick();
    if (props.searchable) {
        searchInputRef.value?.focus();
        return;
    }

    if (visibleEnabledOptions.value.length === 0) return;

    const activeIndex = visibleEnabledOptions.value.findIndex((option) =>
        isSelected(option.value),
    );
    focusIndex(Math.max(activeIndex, 0));
});

const selectOption = (option: AnriSelectOption, close: () => void): void => {
    if (option.disabled) return;

    if (props.multiple) {
        const current = selectedValues.value;
        const next = current.includes(option.value)
            ? current.filter((item) => item !== option.value)
            : [...current, option.value];
        modelValue.value = next as V;
        emit("change", next as V);
        return;
    }

    modelValue.value = option.value as V;
    emit("change", option.value as V);
    close();
};

const removeOption = (value: AnriSelectValue): void => {
    if (props.disabled || !props.multiple) return;
    const next = selectedValues.value.filter((item) => item !== value);
    modelValue.value = next as V;
    emit("change", next as V);
};

const clear = (): void => {
    if (props.disabled) return;
    const next = (props.multiple ? [] : undefined) as V;
    modelValue.value = next;
    emit("change", next);
    emit("clear");
};

const onTriggerKeydown = (event: KeyboardEvent): void => {
    if (props.disabled) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openDropdown();
    }
};

const onSearchCompositionStart = (): void => {
    isComposing = true;
};

const onSearchCompositionEnd = (event: CompositionEvent): void => {
    isComposing = false;
    searchQuery.value = (event.target as HTMLInputElement).value;
};

const onSearchInput = (event: Event): void => {
    if (isComposing) return;
    searchQuery.value = (event.target as HTMLInputElement).value;
};

const onSearchKeydown = (event: KeyboardEvent): void => {
    if (event.isComposing) return;

    if (event.key === "ArrowDown") {
        event.preventDefault();
        if (visibleEnabledOptions.value.length > 0) focusIndex(0);
        return;
    }

    if (event.key === "ArrowUp") {
        event.preventDefault();
        const lastIndex = visibleEnabledOptions.value.length - 1;
        if (lastIndex >= 0) focusIndex(lastIndex);
        return;
    }

    if (event.key === "Enter") {
        event.preventDefault();
    }
};

/* 在首个可用选项上按方向上键时退回搜索框，保持键盘单向流畅往返。 */
const onListKeydownCapture = (event: KeyboardEvent): void => {
    if (!props.searchable || event.key !== "ArrowUp") return;

    const firstEnabled = listRef.value?.querySelector<HTMLElement>(
        '[role="option"]:not([aria-disabled="true"])',
    );
    if (firstEnabled && document.activeElement === firstEnabled) {
        event.preventDefault();
        event.stopPropagation();
        searchInputRef.value?.focus();
    }
};

const clearSearch = (): void => {
    searchQuery.value = "";
    searchInputRef.value?.focus();
};

const sizeClasses: Record<AnriSelectSize, string> = {
    sm: "min-h-9 pl-3 pr-2 py-1 text-sm",
    md: "min-h-11 pl-4 pr-2.5 py-1.5 text-sm",
    lg: "min-h-12 pl-5 pr-3 py-2 text-base",
};

const variantClasses: Record<AnriSelectVariant, string> = {
    default:
        "bg-on-background/5 text-on-background hover:bg-on-background/10 focus-within:bg-on-background/10 focus-within:ring-2 focus-within:ring-on-background/10",
    soft: "bg-surface/70 text-on-background hover:bg-on-background/10 focus-within:bg-on-background/10 focus-within:ring-2 focus-within:ring-on-background/10",
    filled:
        "bg-surface-container text-on-background hover:bg-on-background/10 focus-within:bg-on-background/10 focus-within:ring-2 focus-within:ring-on-background/10",
    ghost: "bg-transparent text-on-background hover:bg-on-background/5 focus-within:bg-on-background/5 focus-within:ring-2 focus-within:ring-on-background/5",
};

const openVariantClasses: Record<AnriSelectVariant, string> = {
    default: "bg-on-background/10 ring-2 ring-on-background/10",
    soft: "bg-on-background/10 ring-2 ring-on-background/10",
    filled: "bg-on-background/10 ring-2 ring-on-background/10",
    ghost: "bg-on-background/5 ring-2 ring-on-background/5",
};

/* 错误态仅替换底色与 ring，ring 透明度跟随聚焦与展开态底色。 */
const invalidVariantClasses: Record<AnriSelectVariant, string> = {
    default:
        "bg-error/5 text-on-background hover:bg-error/10 focus-within:bg-error/10 focus-within:ring-2 focus-within:ring-error/10",
    soft: "bg-error/5 text-on-background hover:bg-error/10 focus-within:bg-error/10 focus-within:ring-2 focus-within:ring-error/10",
    filled:
        "bg-error/5 text-on-background hover:bg-error/10 focus-within:bg-error/10 focus-within:ring-2 focus-within:ring-error/10",
    ghost: "bg-transparent text-on-background hover:bg-error/5 focus-within:bg-error/5 focus-within:ring-2 focus-within:ring-error/5",
};

const invalidOpenVariantClasses: Record<AnriSelectVariant, string> = {
    default: "bg-error/10 ring-2 ring-error/10",
    soft: "bg-error/10 ring-2 ring-error/10",
    filled: "bg-error/10 ring-2 ring-error/10",
    ghost: "bg-error/5 ring-2 ring-error/5",
};

const triggerStateClasses = computed(() => {
    if (props.invalid) {
        return [
            invalidVariantClasses[props.variant],
            isOpen.value ? invalidOpenVariantClasses[props.variant] : "",
        ];
    }
    return [
        variantClasses[props.variant],
        isOpen.value ? openVariantClasses[props.variant] : "",
    ];
});

/* 强制色会抹平半透明底色，选中项用系统色表达。 */
const optionClasses: Record<SelectionState, string> = {
    selected: "bg-primary/10 forced-colors:bg-[Highlight]",
    idle: "hover:bg-on-background/5",
};

const labelClasses: Record<SelectionState, string> = {
    selected: "text-primary forced-colors:text-[HighlightText]",
    idle: "text-on-background group-hover:text-primary",
};

const hintClasses: Record<SelectionState, string> = {
    selected: "forced-colors:text-[HighlightText]",
    idle: "",
};
</script>

<template>
    <AnriDropdown
        v-bind="rootAttrs"
        v-model="isOpen"
        :align="resolvedAlign"
        :placement="props.placement"
        :block="!hasCustomTrigger"
        :match-trigger-width="!hasCustomTrigger"
        :width-class="props.widthClass"
        :panel-class="props.panelClass"
        :panel-role="props.searchable ? 'dialog' : 'none'"
    >
        <template #trigger>
            <slot
                v-if="hasCustomTrigger"
                name="trigger"
                :toggle="toggleDropdown"
                :open="openDropdown"
                :close="closeDropdown"
                :isOpen="isOpen"
                :selected="triggerSelected"
                :clear="clear"
            />

            <div
                v-else
                class="relative flex w-full items-center gap-2 rounded-xl font-bold transition-all motion-reduce:transition-none duration-200 ease-out forced-colors:outline-1 forced-colors:outline-[ButtonBorder]"
                :class="[
                    sizeClasses[props.size],
                    triggerStateClasses,
                    props.disabled ? 'opacity-50 cursor-not-allowed' : '',
                ]"
            >
                <button
                    v-bind="triggerAttrs"
                    type="button"
                    role="combobox"
                    :disabled="props.disabled"
                    :aria-expanded="isOpen"
                    aria-haspopup="listbox"
                    :aria-controls="listboxId"
                    class="absolute inset-0 rounded-xl outline-none"
                    :class="
                        props.disabled ? 'cursor-not-allowed' : 'cursor-pointer'
                    "
                    @click="toggleDropdown"
                    @keydown="onTriggerKeydown"
                >
                    <span class="sr-only">{{ accessibleSummaryText }}</span>
                </button>

                <div
                    class="pointer-events-none relative flex min-w-0 flex-1 flex-wrap items-center gap-1.5"
                >
                    <template
                        v-if="props.multiple && selectedOptions.length > 0"
                    >
                        <span
                            v-for="option in visibleSelectedTags"
                            :key="option.value"
                            class="inline-flex max-w-full items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]"
                        >
                            <span class="truncate">{{ option.label }}</span>
                            <button
                                type="button"
                                :disabled="props.disabled"
                                class="pointer-events-auto relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center rounded p-0.5 text-primary/70 transition-colors motion-reduce:transition-none duration-150 hover:bg-primary/15 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed"
                                :aria-label="removeTagText(option.label)"
                                @click.stop="removeOption(option.value)"
                            >
                                <XMarkIcon
                                    class="h-3 w-3"
                                    aria-hidden="true"
                                />
                            </button>
                        </span>
                        <span
                            v-if="hiddenTagCount > 0"
                            class="inline-flex items-center rounded-lg bg-on-background/10 px-2 py-0.5 text-xs font-semibold text-on-background/70"
                        >
                            +{{ hiddenTagCount }}
                        </span>
                    </template>

                    <template
                        v-else-if="!props.multiple && selectedSingleOption"
                    >
                        <div
                            v-if="selectedSingleOption.image"
                            class="h-5 w-5 shrink-0"
                        >
                            <AnriImage
                                :src="selectedSingleOption.image"
                                img-class="rounded object-cover"
                                spinner-size="sm"
                                :w-full="true"
                                :h-full="true"
                            />
                        </div>
                        <span class="truncate text-on-background">
                            {{ selectedSingleOption.label }}
                        </span>
                    </template>

                    <span
                        v-else-if="!props.multiple && hasSelection"
                        class="truncate text-on-background"
                    >
                        {{ selectedValues[0] }}
                    </span>

                    <span v-else class="truncate text-on-background/30">
                        {{ props.placeholder }}
                    </span>
                </div>

                <div
                    class="pointer-events-none relative z-10 flex shrink-0 items-center gap-0.5"
                >
                    <Transition
                        enter-active-class="transition-all motion-reduce:transition-none duration-200 ease-out"
                        enter-from-class="max-w-0 opacity-0"
                        enter-to-class="max-w-6 opacity-100"
                        leave-active-class="transition-all motion-reduce:transition-none duration-150 ease-in"
                        leave-from-class="max-w-6 opacity-100"
                        leave-to-class="max-w-0 opacity-0"
                    >
                        <button
                            v-if="showClear"
                            type="button"
                            class="pointer-events-auto w-6 shrink-0 cursor-pointer overflow-hidden rounded-lg p-1 text-on-background/40 transition-all motion-reduce:transition-none duration-200 hover:bg-on-background/10 hover:text-on-background/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                            :aria-label="clearText"
                            :title="clearText"
                            @click.stop="clear"
                        >
                            <XMarkIcon class="h-4 w-4" aria-hidden="true" />
                        </button>
                    </Transition>

                    <span
                        class="inline-flex h-6 w-6 items-center justify-center text-on-background/40 transition-transform motion-reduce:transition-none duration-200 ease-out"
                        :class="{ 'rotate-180': isOpen }"
                        aria-hidden="true"
                    >
                        <ChevronDownIcon class="h-4 w-4" />
                    </span>
                </div>
            </div>
        </template>

        <template #menu="{ close }">
            <div v-if="props.searchable" class="relative mb-1">
                <MagnifyingGlassIcon
                    class="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-on-background/40"
                    aria-hidden="true"
                />
                <input
                    ref="searchInputRef"
                    type="text"
                    :value="searchQuery"
                    :placeholder="searchPlaceholderText"
                    :aria-label="searchPlaceholderText"
                    class="w-full rounded-lg bg-on-background/5 py-1.5 pr-7 pl-8 text-sm font-medium text-on-background outline-none transition-colors motion-reduce:transition-none duration-200 ease-out placeholder:text-on-background/40 focus:bg-on-background/10 focus:ring-2 focus:ring-on-background/10"
                    @input="onSearchInput"
                    @compositionstart="onSearchCompositionStart"
                    @compositionend="onSearchCompositionEnd"
                    @keydown="onSearchKeydown"
                />
                <button
                    v-if="searchQuery !== ''"
                    type="button"
                    class="absolute top-1/2 right-1.5 inline-flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-md p-0.5 text-on-background/40 transition-colors motion-reduce:transition-none duration-150 hover:bg-on-background/10 hover:text-on-background/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                    :aria-label="clearText"
                    @click="clearSearch"
                >
                    <XMarkIcon class="h-3.5 w-3.5" aria-hidden="true" />
                </button>
            </div>

            <div
                :id="listboxId"
                ref="listRef"
                role="listbox"
                :aria-multiselectable="props.multiple || undefined"
                class="flex flex-col gap-1"
                :class="
                    props.panelClass
                        ? 'min-h-0 flex-1 overflow-y-auto'
                        : 'max-h-64 overflow-y-auto'
                "
                @keydown.capture="onListKeydownCapture"
            >
                <template v-if="renderSections.length > 0">
                    <div
                        v-for="(section, sectionIdx) in renderSections"
                        :key="section.key"
                        :role="section.groupLabel ? 'group' : undefined"
                        :aria-labelledby="section.labelId"
                        class="flex flex-col gap-1"
                        :class="
                            section.groupLabel && sectionIdx > 0 ? 'mt-1' : ''
                        "
                    >
                        <div
                            v-if="section.groupLabel"
                            :id="section.labelId"
                            class="px-2 py-1 text-xs font-semibold text-on-background/45 select-none"
                        >
                            {{ section.groupLabel }}
                        </div>
                        <button
                            v-for="option in section.options"
                            :key="option.value"
                            type="button"
                            role="option"
                            tabindex="-1"
                            :disabled="option.disabled"
                            :aria-disabled="option.disabled || undefined"
                            :aria-selected="isSelected(option.value)"
                            class="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors motion-reduce:transition-none duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
                            :class="
                                option.disabled
                                    ? 'cursor-not-allowed opacity-40'
                                    : [
                                          'cursor-pointer',
                                          optionClasses[selectionState(option)],
                                      ]
                            "
                            @click="selectOption(option, close)"
                        >
                            <div v-if="option.image" class="h-8 w-8 shrink-0">
                                <AnriImage
                                    :src="option.image"
                                    img-class="rounded-lg object-cover"
                                    spinner-size="sm"
                                    :w-full="true"
                                    :h-full="true"
                                    loading="lazy"
                                />
                            </div>
                            <div class="flex min-w-0 flex-1 flex-col">
                                <span
                                    class="line-clamp-1 text-sm font-bold transition-colors motion-reduce:transition-none"
                                    :class="
                                        option.disabled
                                            ? 'text-on-background'
                                            : labelClasses[
                                                  selectionState(option)
                                              ]
                                    "
                                >
                                    {{ option.label }}
                                </span>
                            </div>
                            <span
                                v-if="option.hint"
                                class="shrink-0 whitespace-nowrap text-xs text-on-background/50"
                                :class="
                                    option.disabled
                                        ? ''
                                        : hintClasses[selectionState(option)]
                                "
                            >
                                {{ option.hint }}
                            </span>
                            <CheckIcon
                                v-if="isSelected(option.value)"
                                class="h-4 w-4 shrink-0 text-primary forced-colors:text-[HighlightText]"
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                </template>

                <div
                    v-else
                    class="px-3 py-4 text-center text-sm text-on-background/50 select-none"
                >
                    {{ emptyText }}
                </div>
            </div>
        </template>
    </AnriDropdown>
</template>
