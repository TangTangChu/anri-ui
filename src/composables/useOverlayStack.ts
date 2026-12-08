import { onMounted, onUnmounted, watch } from "vue";

export interface OverlayLayerOptions {
    /** 该层是否处于打开状态，只有打开的层参与栈管理。 */
    active: () => boolean;
    /** 栈顶层收到 Esc 时调用。 */
    onEscape: () => void;
    /** 栈顶层收到的其他按键，用于方向键一类的层内导航。 */
    onKeydown?: (event: KeyboardEvent) => void;
    /** 弹层容器：焦点导航与手柄输入默认限制在该范围内。 */
    container?: () => HTMLElement | null;
}

interface OverlayLayer extends OverlayLayerOptions {
    id: number;
}

let nextLayerId = 1;
const layers: OverlayLayer[] = [];
let listening = false;

const isClient = (): boolean => typeof document !== "undefined";

const activeLayer = (): OverlayLayer | null => {
    for (let index = layers.length - 1; index >= 0; index -= 1) {
        const layer = layers[index]!;
        if (layer.active()) return layer;
    }
    return null;
};

/** 最上层弹层的容器，用于把焦点导航限制在弹层内部。 */
export const topLayerContainer = (): HTMLElement | null => {
    const layer = activeLayer();
    return layer?.container?.() ?? null;
};

/** 关闭最上层弹层；没有打开的弹层时返回 false。 */
export const dismissTopLayer = (): boolean => {
    const layer = activeLayer();
    if (layer === null) return false;

    layer.onEscape();
    return true;
};

/*
 * 按键只交给最后打开的那一层：Dialog 里开 Dropdown 时，Esc 先关 Dropdown，
 * 再按一次才关闭 Dialog；层外的 Dialog 不会收到这次按键。
 */
const onDocumentKeydown = (event: KeyboardEvent): void => {
    const layer = activeLayer();
    if (!layer) return;

    if (event.key === "Escape") {
        layer.onEscape();
        return;
    }

    layer.onKeydown?.(event);
};

const syncListener = (): void => {
    if (!isClient()) return;

    const needed = layers.some((layer) => layer.active());
    if (needed && !listening) {
        document.addEventListener("keydown", onDocumentKeydown);
        listening = true;
    } else if (!needed && listening) {
        document.removeEventListener("keydown", onDocumentKeydown);
        listening = false;
    }
};

/**
 * 把弹层注册进全局层栈，统一处理 Esc 与层内按键。
 * 栈顶判定按打开顺序，不按组件注册顺序：重新打开时移入栈顶。
 */
export const useOverlayLayer = (options: OverlayLayerOptions): void => {
    nextLayerId += 1;
    const entry: OverlayLayer = { id: nextLayerId - 1, ...options };

    onMounted((): void => {
        layers.push(entry);
        syncListener();
    });

    watch(
        () => options.active(),
        (isActive) => {
            if (isActive) {
                const index = layers.indexOf(entry);
                if (index >= 0) layers.splice(index, 1);
                layers.push(entry);
            }
            syncListener();
        },
        { flush: "sync" },
    );

    onUnmounted((): void => {
        const index = layers.indexOf(entry);
        if (index >= 0) layers.splice(index, 1);
        syncListener();
    });
};
