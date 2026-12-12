<template>
    <AnriOverlay v-model="modelValue">
        <div
            ref="contentRef"
            class="relative w-full h-full flex items-center justify-center p-4 sm:p-8"
        >
            <!-- Close button -->
            <button
                class="absolute top-4 right-4 sm:top-8 sm:right-8 p-2 rounded-xl border-transparent bg-transparent text-on-background hover:bg-primary/5 hover:text-primary active:bg-primary/10 transition-[background-color,border-color,color,box-shadow] motion-reduce:transition-none duration-200 ease-out cursor-pointer z-10"
                :aria-label="text.close"
                @click.stop="closeViewer"
            >
                <XMarkIcon class="w-6 h-6 sm:w-8 sm:h-8" />
            </button>

            <!-- Prev button -->
            <button
                v-if="hasPrev"
                class="absolute left-4 sm:left-8 p-3 rounded-xl border-transparent bg-transparent text-on-background hover:bg-primary/5 hover:text-primary active:bg-primary/10 transition-[background-color,border-color,color,box-shadow] motion-reduce:transition-none duration-200 ease-out cursor-pointer z-10"
                :aria-label="text.prev"
                @click.stop="prevImage"
            >
                <ChevronLeftIcon class="w-6 h-6 sm:w-8 sm:h-8" />
            </button>

            <!-- Next button -->
            <button
                v-if="hasNext"
                class="absolute right-4 sm:right-8 p-3 rounded-xl border-transparent bg-transparent text-on-background hover:bg-primary/5 hover:text-primary active:bg-primary/10 transition-[background-color,border-color,color,box-shadow] motion-reduce:transition-none duration-200 ease-out cursor-pointer z-10"
                :aria-label="text.next"
                @click.stop="nextImage"
            >
                <ChevronRightIcon class="w-6 h-6 sm:w-8 sm:h-8" />
            </button>

            <!-- Image -->
            <div
                ref="viewportRef"
                class="relative w-full h-full overflow-hidden"
                @wheel.prevent="handleWheel"
                @mousedown="startDrag"
                @touchstart.passive="handleTouchStart"
                @touchmove.prevent="handleTouchMove"
                @touchend="handleTouchEnd"
                @click.stop
            >
                <!--
                    外层盒子固定存在并持有过渡名。视图过渡期间新旧画面必须同名配对，
                    所以那条路径不经过 Transition，避免新旧两层同时出现。
                -->
                <div
                    class="absolute inset-0"
                    style="view-transition-name: anri-lightbox-image"
                >
                    <Transition
                        v-if="usesFade"
                        mode="in-out"
                        enter-active-class="transition-opacity motion-reduce:transition-none duration-200 ease-out"
                        enter-from-class="opacity-0"
                        enter-to-class="opacity-100"
                    >
                        <div
                            v-if="displayedImageSrc"
                            :key="displayedImageKey"
                            class="absolute inset-0 flex items-center justify-center"
                        >
                            <img
                                ref="imageRef"
                                :src="displayedImageSrc"
                                class="max-w-full max-h-full object-contain select-none will-change-transform rounded-xl"
                                :style="imageStyle"
                                draggable="false"
                            />
                        </div>
                    </Transition>
                    <div
                        v-else-if="displayedImageSrc"
                        :key="displayedImageKey"
                        class="absolute inset-0 flex items-center justify-center"
                    >
                        <img
                            ref="imageRef"
                            :src="displayedImageSrc"
                            class="max-w-full max-h-full object-contain select-none will-change-transform rounded-xl"
                            :style="imageStyle"
                            draggable="false"
                        />
                    </div>
                </div>
            </div>

            <!-- Bottom controls: counter + wheel mode toggle -->
            <div
                class="absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1 rounded-xl bg-surface/80 backdrop-blur-md select-none"
            >
                <div
                    v-if="images.length > 1"
                    class="px-3 py-2 text-on-background/80 text-sm font-medium tracking-wide"
                >
                    {{ displayedIndex + 1 }} / {{ images.length }}
                </div>
                <div
                    v-if="images.length > 1"
                    class="w-px h-4 bg-on-background/10"
                ></div>
                <button
                    class="p-2 rounded-lg transition-colors motion-reduce:transition-none duration-200 ease-out cursor-pointer"
                    :class="
                        wheelModeClasses[wheelMode === 'zoom' ? 'active' : 'idle']
                    "
                    :title="text.zoom"
                    :aria-label="text.zoom"
                    :aria-pressed="wheelMode === 'zoom'"
                    @click.stop="setWheelMode('zoom')"
                >
                    <MagnifyingGlassPlusIcon class="w-5 h-5" />
                </button>
                <button
                    class="p-2 rounded-lg transition-colors motion-reduce:transition-none duration-200 ease-out cursor-pointer"
                    :class="
                        wheelModeClasses[wheelMode === 'pan' ? 'active' : 'idle']
                    "
                    :title="text.pan"
                    :aria-label="text.pan"
                    :aria-pressed="wheelMode === 'pan'"
                    @click.stop="setWheelMode('pan')"
                >
                    <ArrowsUpDownIcon class="w-5 h-5" />
                </button>
            </div>
        </div>
    </AnriOverlay>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import {
    XMarkIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    MagnifyingGlassPlusIcon,
    ArrowsUpDownIcon,
} from "@heroicons/vue/24/outline";
import { useImageViewer } from "../composables/useImageViewer";
import { useImageCache } from "../composables/useImageCache";
import { useAnriLabels } from "../composables/useAnriLabels";
import { useOverlayLayer } from "../composables/useOverlayStack";
import AnriOverlay from "./AnriOverlay.vue";
import type { AnriLightboxLabels } from "../types";

const props = defineProps<{
    labels?: AnriLightboxLabels;
}>();

const injectedLabels = useAnriLabels();

const text = computed(() => {
    const labels = injectedLabels?.value;
    const lightbox = labels?.lightbox;
    return {
        close: props.labels?.close ?? labels?.close ?? "Close",
        prev: props.labels?.prev ?? lightbox?.prev ?? "Previous image",
        next: props.labels?.next ?? lightbox?.next ?? "Next image",
        zoom: props.labels?.zoom ?? lightbox?.zoom ?? "Wheel to zoom",
        pan: props.labels?.pan ?? lightbox?.pan ?? "Wheel to pan",
    };
});

const { isOpen, images, currentIndex, closeViewer, nextImage, prevImage } =
    useImageViewer();
const { getStatus, setStatus } = useImageCache();

const modelValue = computed({
    get: () => isOpen.value,
    set: (val) => {
        isOpen.value = val;
    },
});

const hasPrev = computed(() => currentIndex.value > 0);
const hasNext = computed(() => currentIndex.value < images.value.length - 1);
const displayedIndex = ref(0);
const displayedImageSrc = computed(
    () => images.value[displayedIndex.value] || "",
);
const displayedImageKey = computed(
    () => `${displayedIndex.value}:${displayedImageSrc.value}`,
);

/* 视图过渡负责切换动画时关闭 Vue 的淡入，避免两套动画叠加。 */
const usesFade = ref(true);

const scale = ref(1);
const translateX = ref(0);
const translateY = ref(0);
const isDragging = ref(false);
const startX = ref(0);
const startY = ref(0);

const contentRef = ref<HTMLElement | null>(null);
const viewportRef = ref<HTMLDivElement | null>(null);
const imageRef = ref<HTMLImageElement | null>(null);

type WheelMode = "zoom" | "pan";
const wheelMode = ref<WheelMode>("zoom");

/* 强制色会抹平半透明底色，当前滚轮模式用系统色表达。 */
const wheelModeClasses: Record<"active" | "idle", string> = {
    active:
        "bg-primary/10 text-primary forced-colors:bg-[Highlight] forced-colors:text-[HighlightText]",
    idle: "text-on-background/60 hover:bg-on-background/10 hover:text-on-background",
};

// Touch State
const lastTouchDistance = ref(0);

const reducedMotionQuery =
    typeof window === "undefined"
        ? null
        : window.matchMedia("(prefers-reduced-motion: reduce)");
const reducedMotion = ref(reducedMotionQuery?.matches ?? false);

const syncReducedMotion = (event: MediaQueryList | MediaQueryListEvent) => {
    reducedMotion.value = event.matches;
};

const imageStyle = computed(() => ({
    transform: `translate(${translateX.value}px, ${translateY.value}px) scale(${scale.value})`,
    cursor: isDragging.value ? "grabbing" : "grab",
    transition:
        isDragging.value || reducedMotion.value
            ? "none"
            : "transform 0.2s ease-out",
}));

const resetTransform = () => {
    scale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
};

// 计算当前缩放倍数下图片可平移的边界；transform-origin 居中时，取溢出量的一半。
const panBounds = () => {
    const viewport = viewportRef.value;
    const img = imageRef.value;
    if (!viewport || !img) return { maxX: 0, maxY: 0 };
    const maxX = Math.max(
        0,
        (img.offsetWidth * scale.value - viewport.clientWidth) / 2,
    );
    const maxY = Math.max(
        0,
        (img.offsetHeight * scale.value - viewport.clientHeight) / 2,
    );
    return { maxX, maxY };
};

const clampTranslate = () => {
    const { maxX, maxY } = panBounds();
    translateX.value = Math.min(maxX, Math.max(-maxX, translateX.value));
    translateY.value = Math.min(maxY, Math.max(-maxY, translateY.value));
};

// 滑动模式：长图按视口宽度适配并从顶部开始，滚轮用于上下浏览。
const applyPanFit = async () => {
    await nextTick();
    const viewport = viewportRef.value;
    const img = imageRef.value;
    if (!viewport || !img) return;

    const fitScale = viewport.clientWidth / img.offsetWidth;
    scale.value = Math.max(1, fitScale);
    translateX.value = 0;
    translateY.value = panBounds().maxY;
};

const setWheelMode = (mode: WheelMode) => {
    if (wheelMode.value === mode) return;
    wheelMode.value = mode;
    if (mode === "pan") {
        void applyPanFit();
    } else {
        resetTransform();
    }
};

const decodedImages = new Set<string>();
const pendingPreloads = new Map<string, Promise<void>>();
let switchRequestId = 0;
let viewerWasOpen = false;

const getImageSrc = (index: number) => images.value[index] || "";

const clampImageIndex = (index: number) => {
    if (images.value.length === 0) return 0;
    return Math.min(Math.max(index, 0), images.value.length - 1);
};

const preloadImage = (src: string): Promise<void> => {
    if (!src || typeof window === "undefined") {
        return Promise.resolve();
    }

    if (decodedImages.has(src)) {
        return Promise.resolve();
    }

    const pending = pendingPreloads.get(src);
    if (pending) {
        return pending;
    }

    if (getStatus(src) !== "loaded") {
        setStatus(src, "loading");
    }

    const task = new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
            const decodeTask = img.decode
                ? img.decode().catch(() => undefined)
                : Promise.resolve();

            decodeTask.then(() => {
                decodedImages.add(src);
                setStatus(src, "loaded");
                resolve();
            });
        };
        img.onerror = () => {
            setStatus(src, "error");
            reject(new Error(`Failed to load image: ${src}`));
        };
        img.src = src;
    }).finally(() => {
        pendingPreloads.delete(src);
    });

    pendingPreloads.set(src, task);
    return task;
};

const preloadAround = (index: number) => {
    const nearbySources = [getImageSrc(index - 1), getImageSrc(index + 1)];
    for (const src of nearbySources) {
        if (src) {
            void preloadImage(src).catch(() => undefined);
        }
    }
};

type SwitchDirection = "next" | "prev";

const renderDisplayedImage = (index: number) => {
    displayedIndex.value = index;
    resetTransform();
    if (wheelMode.value === "pan") {
        void applyPanFit();
    }
    preloadAround(index);
};

/*
 * 上一张、下一张交给视图过渡做带方向的滑动；引擎不支持或用户要求减弱动效时，
 * 回退到透明度淡入。
 */
const commitDisplayedImage = (index: number, direction?: SwitchDirection) => {
    if (
        direction === undefined ||
        reducedMotion.value ||
        typeof document === "undefined" ||
        typeof document.startViewTransition !== "function"
    ) {
        usesFade.value = true;
        renderDisplayedImage(index);
        return;
    }

    usesFade.value = false;
    document.startViewTransition({
        types: [`anri-lightbox-${direction}`],
        update: async () => {
            displayedIndex.value = index;
            resetTransform();
            await nextTick();
            /* 新快照取自新节点，等图片解码完成再捕获，避免截到空白。 */
            await imageRef.value?.decode().catch(() => undefined);
            if (wheelMode.value === "pan") {
                await applyPanFit();
            }
            preloadAround(index);
        },
    });
};

const syncDisplayedImage = async (index: number) => {
    const nextIndex = clampImageIndex(index);
    const src = getImageSrc(nextIndex);
    const requestId = ++switchRequestId;

    if (nextIndex === displayedIndex.value) {
        preloadAround(nextIndex);
        return;
    }

    const direction: SwitchDirection =
        nextIndex > displayedIndex.value ? "next" : "prev";

    try {
        await preloadImage(src);
    } catch (error) {
        console.error(error);
    }

    if (
        requestId !== switchRequestId ||
        !isOpen.value ||
        currentIndex.value !== nextIndex
    ) {
        return;
    }

    commitDisplayedImage(nextIndex, direction);
};

// Mouse Wheel: 缩放模式下滚轮缩放，滑动模式下滚轮上下平移长图
const handleWheel = (e: WheelEvent) => {
    if (wheelMode.value === "pan") {
        translateY.value -= e.deltaY;
        clampTranslate();
        return;
    }

    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const newScale = Math.max(0.5, Math.min(5, scale.value + delta));
    scale.value = newScale;
    if (scale.value === 1) {
        translateX.value = 0;
        translateY.value = 0;
    }
};

const startDrag = (e: MouseEvent) => {
    isDragging.value = true;
    startX.value = e.clientX - translateX.value;
    startY.value = e.clientY - translateY.value;

    window.addEventListener("mousemove", onDragging);
    window.addEventListener("mouseup", stopDrag);
};

const onDragging = (e: MouseEvent) => {
    if (!isDragging.value) return;
    translateX.value = e.clientX - startX.value;
    translateY.value = e.clientY - startY.value;
};

const stopDrag = () => {
    isDragging.value = false;
    window.removeEventListener("mousemove", onDragging);
    window.removeEventListener("mouseup", stopDrag);
};

const handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1 && e.touches[0]) {
        isDragging.value = true;
        startX.value = e.touches[0].clientX - translateX.value;
        startY.value = e.touches[0].clientY - translateY.value;
    } else if (e.touches.length === 2 && e.touches[0] && e.touches[1]) {
        const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY,
        );
        lastTouchDistance.value = dist;
    }
};

const handleTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 1 && isDragging.value && e.touches[0]) {
        translateX.value = e.touches[0].clientX - startX.value;
        translateY.value = e.touches[0].clientY - startY.value;
    } else if (e.touches.length === 2 && e.touches[0] && e.touches[1]) {
        const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY,
        );
        const delta = (dist - lastTouchDistance.value) * 0.01;
        const newScale = Math.max(0.5, Math.min(5, scale.value + delta));
        scale.value = newScale;
        lastTouchDistance.value = dist;
    }
};

const handleTouchEnd = () => {
    isDragging.value = false;
    lastTouchDistance.value = 0;
};

/* Esc 与左右方向键交给层栈处理：Lightbox 开在 Dialog 之上时先关自己。 */
useOverlayLayer({
    active: () => isOpen.value,
    onEscape: closeViewer,
    onKeydown: (event) => {
        if (event.key === "ArrowLeft") prevImage();
        if (event.key === "ArrowRight") nextImage();
    },
    container: () => contentRef.value,
    trapFocus: true,
});

onMounted(() => {
    reducedMotionQuery?.addEventListener("change", syncReducedMotion);
});

onUnmounted(() => {
    reducedMotionQuery?.removeEventListener("change", syncReducedMotion);
    stopDrag();
});

watch(
    () => [isOpen.value, currentIndex.value, images.value] as const,
    ([open, index]) => {
        switchRequestId++;

        if (!open) {
            viewerWasOpen = false;
            return;
        }

        const nextIndex = clampImageIndex(index);
        if (!viewerWasOpen) {
            viewerWasOpen = true;
            commitDisplayedImage(nextIndex);
            return;
        }

        void syncDisplayedImage(nextIndex);
    },
    { flush: "sync" },
);
</script>

<style>
/* 视图过渡的伪元素挂在根元素上，scoped 样式选不中，只能写成全局规则。 */
::view-transition-group(anri-lightbox-image) {
    animation-duration: 0.2s;
    animation-timing-function: ease-out;
}

::view-transition-old(anri-lightbox-image) {
    animation: anri-lightbox-fade-out 0.2s ease-out both;
}

::view-transition-new(anri-lightbox-image) {
    animation: anri-lightbox-fade-in 0.2s ease-out both;
}

html:active-view-transition-type(anri-lightbox-next)::view-transition-old(anri-lightbox-image) {
    animation-name: anri-lightbox-exit-left;
}

html:active-view-transition-type(anri-lightbox-next)::view-transition-new(anri-lightbox-image) {
    animation-name: anri-lightbox-enter-right;
}

html:active-view-transition-type(anri-lightbox-prev)::view-transition-old(anri-lightbox-image) {
    animation-name: anri-lightbox-exit-right;
}

html:active-view-transition-type(anri-lightbox-prev)::view-transition-new(anri-lightbox-image) {
    animation-name: anri-lightbox-enter-left;
}

/* 根快照与页面内容无关，只把时长对齐到 200ms；限定在查看器的过渡类型内，不波及页面自身的视图过渡。 */
html:active-view-transition-type(anri-lightbox-next)::view-transition-group(root),
html:active-view-transition-type(anri-lightbox-next)::view-transition-image-pair(root),
html:active-view-transition-type(anri-lightbox-next)::view-transition-old(root),
html:active-view-transition-type(anri-lightbox-next)::view-transition-new(root),
html:active-view-transition-type(anri-lightbox-prev)::view-transition-group(root),
html:active-view-transition-type(anri-lightbox-prev)::view-transition-image-pair(root),
html:active-view-transition-type(anri-lightbox-prev)::view-transition-old(root),
html:active-view-transition-type(anri-lightbox-prev)::view-transition-new(root) {
    animation-duration: 0.2s;
}

@keyframes anri-lightbox-fade-out {
    from {
        opacity: 1;
    }
    to {
        opacity: 0;
    }
}

@keyframes anri-lightbox-fade-in {
    from {
        opacity: 0;
    }
    to {
        opacity: 1;
    }
}

@keyframes anri-lightbox-exit-left {
    from {
        opacity: 1;
        transform: translateX(0);
    }
    to {
        opacity: 0;
        transform: translateX(-32px);
    }
}

@keyframes anri-lightbox-enter-right {
    from {
        opacity: 0;
        transform: translateX(32px);
    }
    to {
        opacity: 1;
        transform: translateX(0);
    }
}

@keyframes anri-lightbox-exit-right {
    from {
        opacity: 1;
        transform: translateX(0);
    }
    to {
        opacity: 0;
        transform: translateX(32px);
    }
}

@keyframes anri-lightbox-enter-left {
    from {
        opacity: 0;
        transform: translateX(-32px);
    }
    to {
        opacity: 1;
        transform: translateX(0);
    }
}
</style>
