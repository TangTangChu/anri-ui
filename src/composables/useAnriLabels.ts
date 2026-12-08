import { computed, getCurrentInstance, inject, provide, toValue } from "vue";
import type { ComputedRef, InjectionKey } from "vue";
import type { AnriLabels, AnriLabelsSource } from "../types";

export const anriLabelsKey: InjectionKey<ComputedRef<AnriLabels>> = Symbol(
    "anri:labels",
);

/**
 * Provides app-level labels. Must be called in a component setup context.
 * Components resolve props first, then this config, then their built-in defaults.
 */
export const provideAnriLabels = (
    source: AnriLabelsSource,
): ComputedRef<AnriLabels> => {
    const labels = computed(() => toValue(source));
    provide(anriLabelsKey, labels);

    // 同一份文案复制到 app 级 provide：应用树外渲染的消息容器读不到组件级 provide。
    getCurrentInstance()?.appContext.app.provide(anriLabelsKey, labels);

    return labels;
};

export const useAnriLabels = (): ComputedRef<AnriLabels> | undefined =>
    inject(anriLabelsKey, undefined);
