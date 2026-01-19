import { ItemView, WorkspaceLeaf } from 'obsidian';
import * as React from 'react';
import * as ReactDOM from 'react-dom/client';
import { ChatView } from '../ui/ChatView';

export const VIEW_TYPE_GEMINI_CHAT = 'gemini-chat-view';

export class ReactViewAdapter extends ItemView {
    private root: ReactDOM.Root | null = null;

    constructor(leaf: WorkspaceLeaf) {
        super(leaf);
    }

    getViewType(): string {
        return VIEW_TYPE_GEMINI_CHAT;
    }

    getDisplayText(): string {
        return "Gemini Assistant";
    }

    getIcon(): string {
        return "gemini-icon";
    }

    async onOpen() {
        const container = this.containerEl.children[1];
        this.root = ReactDOM.createRoot(container);
        this.root.render(
            React.createElement(ChatView, { app: this.app })
        );
    }

    async onClose() {
        this.root?.unmount();
    }
}
