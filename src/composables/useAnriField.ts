import { computed, reactive, toValue, useId } from "vue";
import type { ComputedRef, MaybeRefOrGetter } from "vue";

export interface AnriFieldOptions {
    /** 字段是否处于错误态：写入 aria-invalid，并作为输入框错误样式的开关。 */
    invalid?: MaybeRefOrGetter<boolean>;
    /** 错误或辅助文案：存在时 aria-describedby 才会指向文案元素。 */
    message?: MaybeRefOrGetter<string | undefined>;
}

export interface AnriField {
    /** 输入框 id，label 的 for 指向它。 */
    id: string;
    /** 文案元素的 id，把 message 渲染到带该 id 的元素上。 */
    messageId: string;
    /** 是否处于错误态。 */
    invalid: boolean;
    /** 是否已提供文案，用于控制提示元素的显示。 */
    hasMessage: boolean;
    /** 可直接 v-bind 到 AnriInput / AnriTextarea 的属性。 */
    attrs: Record<string, string | undefined>;
}

/**
 * 生成字段的 id 与 aria 关联，让 label、错误文案与输入框建立对应关系。
 * 返回值用 reactive 包装，模板里可以直接写 field.id、field.invalid。
 */
export const useAnriField = (options: AnriFieldOptions = {}): AnriField => {
    const id = useId();
    const messageId = `${id}-message`;

    const invalid: ComputedRef<boolean> = computed(
        () => toValue(options.invalid) ?? false,
    );
    const hasMessage: ComputedRef<boolean> = computed(() =>
        Boolean(toValue(options.message)),
    );
    const attrs: ComputedRef<Record<string, string | undefined>> = computed(
        () => ({
            id,
            "aria-describedby": hasMessage.value ? messageId : undefined,
            "aria-invalid": invalid.value ? "true" : undefined,
        }),
    );

    return reactive({ id, messageId, invalid, hasMessage, attrs });
};
