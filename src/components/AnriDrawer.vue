<template>
    <AnriOverlay v-model="modelValue" :labelled-by="title ? titleId : undefined">
        <div class="flex h-full items-end" @mousedown.self="close">
            <Transition
                enter-active-class="transition-transform motion-reduce:transition-none duration-200 ease-out"
                enter-from-class="translate-y-full"
                enter-to-class="translate-y-0"
                leave-active-class="transition-transform motion-reduce:transition-none duration-150 ease-in"
                leave-from-class="translate-y-0"
                leave-to-class="translate-y-full"
                appear
            >
                <div
                    v-if="modelValue"
                    ref="panelRef"
                    class="flex max-h-[85vh] w-full flex-col rounded-t-2xl bg-background p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none"
                    :class="panelClass"
                    tabindex="-1"
                >
                    <div class="mb-4 flex items-center justify-between">
                        <h2
                            v-if="title"
                            :id="titleId"
                            class="text-xl font-bold text-on-background"
                        >
                            {{ title }}
                        </h2>
                        <div v-else />

                        <button
                            v-if="showClose"
                            type="button"
                            class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--on-surface)_5%,transparent)] text-[color-mix(in_srgb,var(--on-surface)_70%,transparent)] transition-colors motion-reduce:transition-none hover:bg-on-background/10 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-on-background/5"
                            :aria-label="closeText"
                            @click="close"
                        >
                            <XMarkIcon class="h-6 w-6" aria-hidden="true" />
                        </button>
                    </div>
                    <div class="min-h-0 flex-1 overflow-y-auto">
                        <slot />
                    </div>
                </div>
            </Transition>
        </div>
    </AnriOverlay>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import { XMarkIcon } from "@heroicons/vue/24/outline";
import AnriOverlay from "./AnriOverlay.vue";
import { useAnriLabels } from "../composables/useAnriLabels";
import { useOverlayLayer } from "../composables/useOverlayStack";

const modelValue = defineModel<boolean>({ default: false });

const props = withDefaults(
    defineProps<{
        title?: string;
        showClose?: boolean;
        panelClass?: string;
        closeLabel?: string;
    }>(),
    {
        showClose: true,
        panelClass: "",
    },
);

const injectedLabels = useAnriLabels();

const closeText = computed(
    () => props.closeLabel ?? injectedLabels?.value?.close ?? "Close",
);

const titleId = useId();
const panelRef = ref<HTMLElement | null>(null);

const close = (): void => {
    modelValue.value = false;
};

useOverlayLayer({
    active: () => modelValue.value,
    onEscape: close,
    container: () => panelRef.value,
    trapFocus: true,
});

watch(modelValue, (isOpen) => {
    if (!isOpen) return;
    nextTick(() => {
        panelRef.value?.focus();
    });
});
</script>
