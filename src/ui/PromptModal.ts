import { App, Modal, Setting } from 'obsidian';

export class PromptModal extends Modal {
    result: string;
    onSubmit: (result: string) => void;

    constructor(app: App, onSubmit: (result: string) => void) {
        super(app);
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;

        contentEl.createEl("h2", { text: "Ask Gemini" });

        const inputContainer = contentEl.createDiv();
        const inputEl = inputContainer.createEl("textarea", {
            attr: {
                style: "width: 100%; height: 100px; resize: vertical; margin-bottom: 1rem;",
                placeholder: "Type your question here (shift+enter for new line)..."
            }
        });

        // Focus input
        setTimeout(() => inputEl.focus(), 50);

        inputEl.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                this.submit(inputEl.value);
            }
        });

        new Setting(contentEl)
            .addButton((btn) =>
                btn
                    .setButtonText("Ask")
                    .setCta()
                    .onClick(() => {
                        this.submit(inputEl.value);
                    }));
    }

    submit(value: string) {
        this.close();
        this.onSubmit(value);
    }

    onClose() {
        const { contentEl } = this;
        contentEl.empty();
    }
}
