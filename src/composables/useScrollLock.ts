import { onUnmounted, watch } from "vue";

/* 模块级计数：多个浮层同时打开时，只有最后一个关闭后才恢复 body 滚动。 */
let lockCount = 0;

const lock = (): void => {
    lockCount += 1;
    if (lockCount === 1) {
        document.body.style.overflow = "hidden";
    }
};

const unlock = (): void => {
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
        document.body.style.overflow = "";
    }
};

/** 打开期间锁定 body 滚动，关闭或卸载时按引用计数释放。 */
export const useScrollLock = (active: () => boolean): void => {
    let holdsLock = false;

    watch(
        active,
        (isActive) => {
            if (typeof document === "undefined") return;

            if (isActive && !holdsLock) {
                holdsLock = true;
                lock();
            } else if (!isActive && holdsLock) {
                holdsLock = false;
                unlock();
            }
        },
        { immediate: true },
    );

    onUnmounted((): void => {
        if (typeof document === "undefined") return;
        if (!holdsLock) return;

        holdsLock = false;
        unlock();
    });
};
