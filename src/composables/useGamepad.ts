import { onMounted, onUnmounted, ref } from "vue";
import type { Ref } from "vue";
import {
    dismissTopLayer,
    FOCUSABLE_SELECTOR,
    topLayerContainer,
} from "./useOverlayStack";

export type GamepadAction =
    | "up"
    | "down"
    | "left"
    | "right"
    | "confirm"
    | "back";

export interface GamepadNavigationOptions {
    /** 按住方向键后，开始重复之前的等待时间（毫秒）。 */
    repeatDelay?: number;
    /** 按住方向键时的重复间隔（毫秒）。 */
    repeatInterval?: number;
    /** 摇杆死区，低于该值的位移视为未推动。 */
    deadzone?: number;
    /** 确认与返回时触发手柄震动。 */
    haptics?: boolean;
}

export interface GamepadNavigation {
    /** 是否已接入手柄。 */
    connected: Ref<boolean>;
    /** 当前手柄 id，未接入时为 null。 */
    gamepadId: Ref<string | null>;
    /** 停止轮询并移除接入监听。 */
    stop: () => void;
}

/* 这些容器里的方向键按 DOM 顺序移动，不做空间计算。 */
const LINEAR_GROUP_SELECTOR =
    '[role="listbox"], [role="menu"], [role="radiogroup"]';

const GROUP_ITEM_SELECTOR =
    '[role="option"]:not([aria-disabled="true"]), input[type="radio"]:not([disabled]), button:not([disabled])';

/* W3C 标准手柄布局：12、13、14、15 为方向键，0 为 A，1 为 B。 */
const DIRECTION_BUTTONS: Record<number, GamepadAction> = {
    12: "up",
    13: "down",
    14: "left",
    15: "right",
};
const CONFIRM_BUTTON = 0;
const BACK_BUTTON = 1;

const isVisible = (element: HTMLElement): boolean => {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
};

const collectFocusables = (scope: HTMLElement): HTMLElement[] =>
    Array.from(scope.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        isVisible,
    );

const centerOf = (rect: DOMRect): { x: number; y: number } => ({
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
});

/*
 * 空间选点：只保留位于该方向半平面内的候选，得分取前向距离加两倍侧向距离，
 * 保证方向上更近、且尽量不偏离当前列的元素优先。
 */
const pickSpatialTarget = (
    candidates: HTMLElement[],
    current: HTMLElement,
    direction: GamepadAction,
): HTMLElement | null => {
    const origin = centerOf(current.getBoundingClientRect());
    const vertical = direction === "up" || direction === "down";
    let best: HTMLElement | null = null;
    let bestScore = Infinity;

    for (const candidate of candidates) {
        if (candidate === current) continue;

        const center = centerOf(candidate.getBoundingClientRect());
        const deltaX = center.x - origin.x;
        const deltaY = center.y - origin.y;
        const forward =
            direction === "up"
                ? -deltaY
                : direction === "down"
                  ? deltaY
                  : direction === "left"
                    ? -deltaX
                    : deltaX;

        if (forward <= 1) continue;

        const sideways = vertical ? Math.abs(deltaX) : Math.abs(deltaY);
        const score = forward + sideways * 2;

        if (score < bestScore) {
            bestScore = score;
            best = candidate;
        }
    }

    return best;
};

const moveInGroup = (
    group: HTMLElement,
    current: HTMLElement | null,
    direction: GamepadAction,
): void => {
    const items = Array.from(
        group.querySelectorAll<HTMLElement>(GROUP_ITEM_SELECTOR),
    );
    if (items.length === 0) return;

    const step = direction === "up" || direction === "left" ? -1 : 1;
    const index = current === null ? -1 : items.indexOf(current);
    const nextIndex =
        index === -1
            ? 0
            : Math.min(items.length - 1, Math.max(0, index + step));

    items[nextIndex]?.focus();
};

/* 焦点移动范围优先取最上层弹层，其次是整个文档。 */
const moveFocus = (direction: GamepadAction): void => {
    const active = document.activeElement as HTMLElement | null;
    const group = active?.closest<HTMLElement>(LINEAR_GROUP_SELECTOR) ?? null;

    if (group !== null) {
        moveInGroup(group, active, direction);
        return;
    }

    const scope = topLayerContainer() ?? document.body;
    const candidates = collectFocusables(scope);
    if (candidates.length === 0) return;

    if (active === null || active === document.body || !scope.contains(active)) {
        candidates[0]?.focus();
        return;
    }

    pickSpatialTarget(candidates, active, direction)?.focus();
};

const pressActive = (): void => {
    (document.activeElement as HTMLElement | null)?.click();
};

/* 返回键先关闭最上层弹层；没有弹层时再从当前元素上移开焦点。 */
const goBack = (): void => {
    if (dismissTopLayer()) return;
    (document.activeElement as HTMLElement | null)?.blur();
};

/**
 * 手柄输入：方向键与左摇杆移动焦点，A 触发当前元素，B 关闭最上层弹层。
 * 轮询使用 requestAnimationFrame，只在至少接入一个手柄时运行，多手柄时只取第一个。
 */
export const useGamepadNavigation = (
    options: GamepadNavigationOptions = {},
): GamepadNavigation => {
    const repeatDelay = options.repeatDelay ?? 400;
    const repeatInterval = options.repeatInterval ?? 110;
    const deadzone = options.deadzone ?? 0.5;
    const haptics = options.haptics ?? false;

    const connected = ref(false);
    const gamepadId = ref<string | null>(null);

    const held = new Map<GamepadAction, { since: number; firedAt: number }>();
    let running = false;
    let frame = 0;

    const vibrate = (pad: Gamepad, strong: number, weak: number): void => {
        if (!haptics) return;
        void pad.vibrationActuator?.playEffect("dual-rumble", {
            duration: 60,
            strongMagnitude: strong,
            weakMagnitude: weak,
        });
    };

    const fire = (action: GamepadAction, pad: Gamepad): void => {
        switch (action) {
            case "confirm":
                pressActive();
                vibrate(pad, 0.5, 0.4);
                return;
            case "back":
                goBack();
                vibrate(pad, 0.3, 0.2);
                return;
            default:
                moveFocus(action);
                vibrate(pad, 0.1, 0.2);
        }
    };

    const readHeldActions = (pad: Gamepad): GamepadAction[] => {
        const actions: GamepadAction[] = [];

        for (const [index, action] of Object.entries(DIRECTION_BUTTONS)) {
            const button = pad.buttons[Number(index)];
            if (button !== undefined && button.value > 0.5) actions.push(action);
        }

        const axisX = pad.axes[0] ?? 0;
        const axisY = pad.axes[1] ?? 0;
        if (axisX < -deadzone) actions.push("left");
        if (axisX > deadzone) actions.push("right");
        if (axisY < -deadzone) actions.push("up");
        if (axisY > deadzone) actions.push("down");

        if ((pad.buttons[CONFIRM_BUTTON]?.value ?? 0) > 0.5) {
            actions.push("confirm");
        }
        if ((pad.buttons[BACK_BUTTON]?.value ?? 0) > 0.5) {
            actions.push("back");
        }

        return actions;
    };

    const firstConnectedPad = (): Gamepad | null => {
        for (const pad of navigator.getGamepads()) {
            if (pad !== null && pad.connected) return pad;
        }
        return null;
    };

    const tick = (now: number): void => {
        if (!running) return;

        const pad = firstConnectedPad();

        if (pad === null) {
            halt();
            return;
        }

        connected.value = true;
        gamepadId.value = pad.id;

        const active = readHeldActions(pad);

        for (const action of active) {
            const entry = held.get(action);
            const isDirection =
                action === "up" ||
                action === "down" ||
                action === "left" ||
                action === "right";

            if (entry === undefined) {
                held.set(action, { since: now, firedAt: now });
                fire(action, pad);
                continue;
            }

            if (!isDirection) continue;

            const delay =
                now - entry.since < repeatDelay ? repeatDelay : repeatInterval;

            if (now - entry.firedAt >= delay) {
                entry.firedAt = now;
                fire(action, pad);
            }
        }

        for (const action of held.keys()) {
            if (!active.includes(action)) held.delete(action);
        }

        frame = requestAnimationFrame(tick);
    };

    const release = (): void => {
        held.clear();
        connected.value = false;
        gamepadId.value = null;
    };

    /* 只停循环、保留监听：手柄重新接入时靠接入事件再次启动。 */
    const halt = (): void => {
        running = false;
        if (frame !== 0) cancelAnimationFrame(frame);
        frame = 0;
        release();
    };

    const stop = (): void => {
        halt();
        window.removeEventListener("gamepadconnected", onGamepadConnected);
        window.removeEventListener("gamepaddisconnected", onGamepadDisconnected);
    };

    /* 轮询只在至少接入一个手柄时运行：接入事件启动，全部断开后停止。 */
    const onGamepadConnected = (): void => {
        if (running) return;
        running = true;
        frame = requestAnimationFrame(tick);
    };

    const onGamepadDisconnected = (): void => {
        if (firstConnectedPad() === null) {
            halt();
        }
    };

    onMounted(() => {
        if (
            typeof navigator === "undefined" ||
            typeof navigator.getGamepads !== "function"
        ) {
            return;
        }

        window.addEventListener("gamepadconnected", onGamepadConnected);
        window.addEventListener("gamepaddisconnected", onGamepadDisconnected);

        /* 手柄在本页面已有过输入时不会再触发接入事件，挂载时直接检查一次。 */
        if (firstConnectedPad() !== null) {
            onGamepadConnected();
        }
    });

    onUnmounted(stop);

    return { connected, gamepadId, stop };
};
