import { inject, ref } from "vue";
import type { InjectionKey, Ref } from "vue";
import type { AnriToastItem, AnriToastType } from "../types";

export interface AnriToastState {
    toasts: Ref<readonly AnriToastItem[]>;
    /**
     * duration 传 0 时消息常驻，需手动关闭。
     * 返回消息 id，可直接交给 dismissToast。
     */
    showToast: (
        type: AnriToastType,
        message: string,
        duration?: number,
    ) => number;
    dismissToast: (id: number) => void;
    /** 暂停自动关闭计时，鼠标悬停或键盘聚焦时由 AnriToast 调用。 */
    pauseToast: (id: number) => void;
    /** 从暂停处继续自动关闭计时。 */
    resumeToast: (id: number) => void;
    /** 清空所有消息与计时器，应用卸载时由 AnriUI 调用。 */
    dispose: () => void;
}

export const toastKey: InjectionKey<AnriToastState> = Symbol("anri:toast");

/** 同时显示的最大条数，超出时丢弃最早的一条。 */
const MAX_TOASTS = 5;

interface ToastTimer {
    handle: ReturnType<typeof setTimeout>;
    startedAt: number;
    remaining: number;
    paused: boolean;
}

/**
 * Creates the app-level toast state.
 * onShow 在每条消息入队前调用，AnriUI 用它按需挂载消息容器。
 * Shared singleton per Vue app (per SSR request).
 */
export const createToastState = (options: {
    onShow?: () => void;
} = {}): AnriToastState => {
    const toasts = ref<AnriToastItem[]>([]);
    const timers = new Map<number, ToastTimer>();
    let nextToastId = 0;

    const clearTimer = (id: number): void => {
        const timer = timers.get(id);
        if (timer === undefined) {
            return;
        }
        clearTimeout(timer.handle);
        timers.delete(id);
    };

    const dismissToast = (id: number): void => {
        clearTimer(id);
        toasts.value = toasts.value.filter((toast) => toast.id !== id);
    };

    const schedule = (id: number, remaining: number): void => {
        timers.set(id, {
            handle: setTimeout(() => dismissToast(id), remaining),
            startedAt: Date.now(),
            remaining,
            paused: false,
        });
    };

    const pauseToast = (id: number): void => {
        const timer = timers.get(id);
        if (timer === undefined || timer.paused) {
            return;
        }
        clearTimeout(timer.handle);
        timer.remaining = Math.max(
            0,
            timer.remaining - (Date.now() - timer.startedAt),
        );
        timer.paused = true;
    };

    const resumeToast = (id: number): void => {
        const timer = timers.get(id);
        if (timer === undefined || !timer.paused) {
            return;
        }
        timer.startedAt = Date.now();
        timer.paused = false;
        timer.handle = setTimeout(() => dismissToast(id), timer.remaining);
    };

    const dispose = (): void => {
        timers.forEach((timer) => clearTimeout(timer.handle));
        timers.clear();
        toasts.value = [];
    };

    const showToast = (
        type: AnriToastType,
        message: string,
        duration = 3000,
    ): number => {
        if (duration < 0) {
            throw new RangeError(
                "[anri-ui] Toast duration must be 0 or a positive number.",
            );
        }
        options.onShow?.();
        const id = ++nextToastId;
        const next = [...toasts.value, { id, type, message }];
        const overflow = next.length - MAX_TOASTS;
        if (overflow > 0) {
            next.splice(0, overflow).forEach((toast) => clearTimer(toast.id));
        }
        toasts.value = next;
        if (duration > 0) {
            schedule(id, duration);
        }
        return id;
    };

    return {
        toasts,
        showToast,
        dismissToast,
        pauseToast,
        resumeToast,
        dispose,
    };
};

export const useToast = (): AnriToastState => {
    const toast = inject(toastKey);
    if (!toast) {
        throw new Error(
            "[anri-ui] Toast is not installed. Call app.use(AnriUI) first.",
        );
    }
    return toast;
};
