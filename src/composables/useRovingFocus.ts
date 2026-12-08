import { onUnmounted, toValue, watch } from "vue";
import type { MaybeRefOrGetter } from "vue";

export interface RovingFocusOptions {
    /** 选项容器，键盘监听注册在这个元素上。 */
    container: MaybeRefOrGetter<HTMLElement | null>;
    /** 选项选择器，默认取未禁用的 role="option"。 */
    itemSelector?: string;
    /** 首尾是否循环，默认不循环。 */
    loop?: boolean;
}

export interface RovingFocus {
    /** 把焦点移到第 index 个选项，越界时不动作。 */
    focusIndex: (index: number) => void;
}

const STEP_KEYS: Record<string, -1 | 1> = {
    ArrowDown: 1,
    ArrowUp: -1,
    ArrowRight: 1,
    ArrowLeft: -1,
};

/**
 * 方向键、Home、End 在容器内的选项之间移动焦点。
 * 监听注册在容器上，只处理容器内的按键。
 */
export const useRovingFocus = (options: RovingFocusOptions): RovingFocus => {
    const selector =
        options.itemSelector ?? '[role="option"]:not([aria-disabled="true"])';

    let listenerTarget: HTMLElement | null = null;

    const getItems = (): HTMLElement[] => {
        const target = listenerTarget ?? toValue(options.container);
        return Array.from(target?.querySelectorAll<HTMLElement>(selector) ?? []);
    };

    const focusIndex = (index: number): void => {
        getItems()[index]?.focus();
    };

    const onKeydown = (event: KeyboardEvent): void => {
        const step = STEP_KEYS[event.key];
        const isEdgeKey = event.key === "Home" || event.key === "End";
        if (step === undefined && !isEdgeKey) return;

        const items = getItems();
        if (items.length === 0) return;

        event.preventDefault();

        const active = document.activeElement as HTMLElement | null;
        const currentIndex = active ? items.indexOf(active) : -1;

        let nextIndex: number;
        if (isEdgeKey) {
            nextIndex = event.key === "Home" ? 0 : items.length - 1;
        } else if (currentIndex === -1) {
            nextIndex = step === 1 ? 0 : items.length - 1;
        } else {
            nextIndex = currentIndex + step;
        }

        if (options.loop) {
            nextIndex = (nextIndex + items.length) % items.length;
        } else {
            nextIndex = Math.min(items.length - 1, Math.max(0, nextIndex));
        }

        items[nextIndex]?.focus();
    };

    const detach = (): void => {
        listenerTarget?.removeEventListener("keydown", onKeydown);
        listenerTarget = null;
    };

    watch(
        () => toValue(options.container),
        (element) => {
            detach();
            if (!element) return;
            listenerTarget = element;
            element.addEventListener("keydown", onKeydown);
        },
        { immediate: true, flush: "post" },
    );

    onUnmounted(detach);

    return { focusIndex };
};
