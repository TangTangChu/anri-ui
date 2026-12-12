import { computed, shallowRef } from "vue";

/*
 * 模态 dialog 打开期间，文档内除它子树以外的节点全部 inert，顶层顺序也不能豁免。
 * 需要保持可操作的浮层（Toast）只能挂进最上层那个 dialog 的子树。
 */
const openDialogs = shallowRef<HTMLDialogElement[]>([]);

/** 最上层的模态对话框，没有打开的对话框时为 null。 */
export const topModalDialog = computed<HTMLDialogElement | null>(
    () => openDialogs.value[openDialogs.value.length - 1] ?? null,
);

/** 登记一个已打开的模态对话框，返回撤销登记的函数。 */
export const registerModalDialog = (
    dialog: HTMLDialogElement,
): (() => void) => {
    openDialogs.value = [...openDialogs.value, dialog];

    return () => {
        openDialogs.value = openDialogs.value.filter(
            (entry) => entry !== dialog,
        );
    };
};
