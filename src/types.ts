import type { MaybeRefOrGetter } from "vue";

export type AnriSelectValue = string | number;

export type AnriSelectModelValue =
    | AnriSelectValue
    | AnriSelectValue[]
    | null
    | undefined;

export interface AnriSelectOption {
    value: AnriSelectValue;
    label: string;
    hint?: string;
    image?: string;
    disabled?: boolean;
}

export interface AnriSelectOptionGroup {
    label: string;
    options: AnriSelectOption[];
}

export type AnriSelectItem = AnriSelectOption | AnriSelectOptionGroup;

export interface AnriSelectLabels {
    searchPlaceholder?: string;
    empty?: string;
    removeTag?: (label: string) => string;
}

export interface AnriPrevNextTarget {
    to: string;
    title: string;
}

export interface AnriPaginationLabels {
    nav?: string;
    prev?: string;
    next?: string;
    page?: (page: number) => string;
}

export interface AnriLoadMoreLabels {
    loading?: string;
    loadMore?: string;
    noMore?: string;
}

export interface AnriPrevNextLabels {
    nav?: string;
    prev?: string;
    next?: string;
}

export interface AnriLocaleOption {
    code: string;
    name: string;
}

export interface AnriLightboxLabels {
    close?: string;
    prev?: string;
    next?: string;
    zoom?: string;
    pan?: string;
}

export type AnriToastType = "info" | "succ" | "warn" | "error" | "plain";

export interface AnriToastItem {
    id: number;
    type: AnriToastType;
    message: string;
}

export interface AnriLabels {
    close?: string;
    clear?: string;
    search?: string;
    loading?: string;
    pagination?: AnriPaginationLabels;
    loadMore?: Omit<AnriLoadMoreLabels, "loading">;
    prevNext?: AnriPrevNextLabels;
    lightbox?: Omit<AnriLightboxLabels, "close">;
    select?: AnriSelectLabels;
    switchLanguage?: string;
    toggleTheme?: string;
}

export type AnriLabelsSource = MaybeRefOrGetter<AnriLabels>;
