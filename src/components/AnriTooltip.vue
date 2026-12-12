<template>
    <div
        ref="reference"
        class="relative"
        @mouseenter="show = true"
        @mouseleave="show = false"
        @focusin="show = true"
        @focusout="show = false"
    >
        <slot />
        <Teleport to="body">
            <Transition
                enter-active-class="transition-[opacity,scale] motion-reduce:transition-none duration-200 ease-out"
                enter-from-class="opacity-0 scale-95"
                enter-to-class="opacity-100 scale-100"
                leave-active-class="transition-[opacity,scale] motion-reduce:transition-none duration-150 ease-in"
                leave-from-class="opacity-100 scale-100"
                leave-to-class="opacity-0 scale-95"
            >
                <div
                    v-if="show && content"
                    ref="floating"
                    popover="manual"
                    role="tooltip"
                    class="inset-auto m-0 overflow-visible px-3 py-2 text-left leading-relaxed break-words bg-primary rounded-xl text-on-primary w-max max-w-xs shadow-float origin-center pointer-events-none"
                    :style="floatingStyles"
                >
                    {{ content }}
                </div>
            </Transition>
        </Teleport>
    </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";
import { useFloating, offset, flip, shift, autoUpdate } from "@floating-ui/vue";

const props = withDefaults(
    defineProps<{
        content?: string;
    }>(),
    {
        content: "",
    },
);

const show = ref(false);
const reference = ref<HTMLElement | null>(null);
const floating = ref<HTMLElement | null>(null);

/* 顶层元素的包含块是视口，坐标必须按 fixed 策略计算，页面滚动时才不会偏移。 */
const { floatingStyles } = useFloating(reference, floating, {
    placement: "top",
    strategy: "fixed",
    middleware: [
        offset(10),
        flip({ padding: 8 }),
        shift({ padding: 8 }),
    ],
    whileElementsMounted: autoUpdate,
    transform: false,
});

/* 节点插入后立即进入顶层：晚于这一帧的话，入场过渡会在 display: none 期间跑完。 */
watch(
    floating,
    (element) => {
        element?.showPopover();
    },
    { flush: "post" },
);
</script>
