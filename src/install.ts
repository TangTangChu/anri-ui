import { createVNode, render } from "vue";
import type { App } from "vue";
import AnriToast from "./components/AnriToast.vue";
import { createImageViewer, imageViewerKey } from "./composables/useImageViewer";
import { createToastState, toastKey } from "./composables/useToast";

/**
 * Installs the app-level state used by AnriLightbox / useImageViewer and
 * AnriToast / useToast. Both are shared singletons per Vue app (per SSR request).
 * The toast container is rendered outside the app tree and mounted into body,
 * so the template no longer needs a manual <AnriToast />.
 */
export const AnriUI = {
    install(app: App): void {
        app.provide(imageViewerKey, createImageViewer());

        let unmountToastHost: (() => void) | null = null;

        /*
         * 等到第一条消息出现才挂载容器：此时应用已挂载，容器能读到
         * provideAnriLabels 写入的 app 级文案。
         */
        const mountToastHost = (): void => {
            if (unmountToastHost !== null || typeof document === "undefined") {
                return;
            }

            const host = document.createElement("div");
            document.body.append(host);

            const vnode = createVNode(AnriToast);
            // 沿用应用上下文，消息容器才能读到 app 级 provide。
            vnode.appContext = app._context;
            render(vnode, host);

            unmountToastHost = () => {
                render(null, host);
                host.remove();
            };
        };

        const toast = createToastState({ onShow: mountToastHost });
        app.provide(toastKey, toast);

        app.onUnmount(() => {
            unmountToastHost?.();
            toast.dispose();
        });
    },
};
