<template>
    <nav
        class="my-8 flex items-center justify-center gap-2 @container"
        :aria-label="text.nav"
    >
        <AnriButton
            variant="ghost"
            size="sm"
            :disabled="currentPage <= 1"
            :loading="loading"
            :aria-label="text.prev"
            @click="onPageChange(currentPage - 1)"
        >
            <template #icon>
                <ChevronLeftIcon class="h-4 w-4" />
            </template>
        </AnriButton>

        <template v-if="layout === 'default'">
            <div
                v-for="range in pageRanges"
                :key="range.name"
                class="items-center gap-1"
                :class="range.visibility"
            >
                <template
                    v-for="(page, index) in pageWindow(range.max)"
                    :key="`${page}-${index}`"
                >
                    <span
                        v-if="page === 'ellipsis'"
                        class="px-1 text-sm text-on-background/45 w-6 text-center select-none"
                        aria-hidden="true"
                    >
                        …
                    </span>
                    <AnriButton
                        v-else
                        :variant="page === currentPage ? 'primary' : 'ghost'"
                        size="sm"
                        :disabled="loading"
                        class="min-w-9 forced-colors:outline-offset-2 forced-colors:outline-2 forced-colors:outline-[Highlight]"
                        :aria-current="page === currentPage ? 'page' : undefined"
                        :aria-label="text.page(page)"
                        @click="onPageChange(page)"
                    >
                        {{ page }}
                    </AnriButton>
                </template>
            </div>
        </template>

        <div
            class="mx-2 items-center gap-1"
            :class="layout === 'compact' ? 'flex' : 'hidden @max-[400px]:flex'"
        >
            <input
                type="number"
                :value="currentPage"
                @keyup.enter="handleInputPageChange"
                @blur="handleInputPageChange"
                min="1"
                :max="totalPages"
                class="w-12 h-9 text-center text-sm font-semibold rounded-xl bg-transparent text-on-background hover:bg-primary/5 hover:text-primary focus:bg-primary/5 focus:text-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all motion-reduce:transition-none duration-200 ease-out"
                :aria-label="text.nav"
            />
            <span class="text-sm font-semibold text-on-background/50 px-1"
                >/</span
            >
            <span class="text-sm font-semibold text-on-background/80 px-2">{{
                totalPages
            }}</span>
        </div>

        <AnriButton
            variant="ghost"
            size="sm"
            iconPlacement="end"
            :disabled="currentPage >= totalPages"
            :loading="loading"
            :aria-label="text.next"
            @click="onPageChange(currentPage + 1)"
        >
            <template #icon>
                <ChevronRightIcon class="h-4 w-4" />
            </template>
        </AnriButton>
    </nav>
</template>

<script setup lang="ts">
import { ChevronLeftIcon, ChevronRightIcon } from "@heroicons/vue/24/outline";
import { computed } from "vue";
import AnriButton from "./AnriButton.vue";
import { useAnriLabels } from "../composables/useAnriLabels";
import type { AnriPaginationLabels } from "../types";

const props = withDefaults(
    defineProps<{
        currentPage: number;
        totalPages: number;
        maxVisiblePages?: number;
        loading?: boolean;
        layout?: "default" | "compact";
        labels?: AnriPaginationLabels;
    }>(),
    {
        maxVisiblePages: 7,
        loading: false,
        layout: "default",
    },
);

const injectedLabels = useAnriLabels();

const text = computed(() => {
    const labels = injectedLabels?.value?.pagination;
    return {
        nav: props.labels?.nav ?? labels?.nav ?? "Pagination",
        prev: props.labels?.prev ?? labels?.prev ?? "Previous page",
        next: props.labels?.next ?? labels?.next ?? "Next page",
        page:
            props.labels?.page ??
            labels?.page ??
            ((page: number) => `Page ${page}`),
    };
});

const emit = defineEmits<{
    (e: "page-change", page: number): void;
}>();

/*
 * 两档省略策略同时存在于 DOM，由容器宽度决定显示哪一档：组件自身宽度不足 640px
 * 时收窄省略，不足 400px 时降级为数字输入。容器查询要求根元素保持块级宽度。
 */
const pageRanges = computed(() => [
    {
        name: "wide",
        max: props.maxVisiblePages,
        visibility: "hidden @min-[640px]:flex",
    },
    {
        name: "narrow",
        max: 5,
        visibility: "flex @min-[640px]:hidden @max-[400px]:hidden",
    },
]);

const pageWindow = (max: number): Array<number | "ellipsis"> => {
    const total = props.totalPages;
    const current = props.currentPage;

    if (total <= max) {
        return Array.from({ length: total }, (_, index) => index + 1);
    }

    // 动态调整显示策略：优先填满可用空间，再考虑省略
    const pages: Array<number | "ellipsis"> = [];
    const sideCount = Math.floor((max - 3) / 2);
    let start = current - sideCount;
    let end = current + sideCount;
    if (start <= 2) {
        end = max - 1;
        start = 2;
    }
    if (end >= total - 1) {
        start = total - (max - 2);
        end = total - 1;
    }

    pages.push(1);

    if (start > 2) {
        pages.push("ellipsis");
    } else if (total > 2) {
        for (let i = 2; i < start; i++) {
            pages.push(i);
        }
    }

    for (let i = start; i <= end; i++) {
        if (i > 1 && i < total) {
            pages.push(i);
        }
    }

    if (end < total - 1) {
        pages.push("ellipsis");
    } else if (total > 1) {
        for (let i = end + 1; i < total; i++) {
            pages.push(i);
        }
    }

    pages.push(total);

    return pages;
};

const onPageChange = (page: number): void => {
    if (page === props.currentPage || page < 1 || page > props.totalPages) {
        return;
    }

    emit("page-change", page);
};

const handleInputPageChange = (evt: Event) => {
    const target = evt.target as HTMLInputElement;
    let page = parseInt(target.value, 10);

    if (isNaN(page)) {
        target.value = props.currentPage.toString();
        return;
    }

    if (page < 1) page = 1;
    if (page > props.totalPages) page = props.totalPages;

    target.value = page.toString();

    if (page !== props.currentPage) {
        onPageChange(page);
    }
};
</script>

<style scoped>
input[type="number"]::-webkit-inner-spin-button,
input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
}
input[type="number"] {
    -moz-appearance: textfield;
}
</style>
