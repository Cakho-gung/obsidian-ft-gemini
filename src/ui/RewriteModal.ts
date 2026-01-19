import { App, Modal, Setting, Notice } from 'obsidian';
import { geminiService } from '../services/gemini';

export class RewriteModal extends Modal {
    selectedText: string;
    context: string;
    onSubmit: (result: string) => void;
    
    constructor(app: App, selectedText: string, onSubmit: (result: string) => void, context: string = "") {
        super(app);
        this.selectedText = selectedText;
        this.context = context;
        this.onSubmit = onSubmit;
    }

    onOpen() {
        const { contentEl } = this;
        
        const title = this.selectedText ? "Rewrite Selection" : "Write with Gemini";
        contentEl.createEl("h2", { text: title });

        const instructionContainer = contentEl.createDiv();
        const instructionEl = instructionContainer.createEl("textarea", {
            attr: {
                style: "width: 100%; height: 100px; resize: vertical; margin-bottom: 1rem;",
                placeholder: this.selectedText 
                    ? "How should I rewrite this? (e.g. 'Make it shorter', 'Translate to Spanish')" 
                    : "What should I write? (e.g. 'Write a haiku about coding')"
            }
        });

        // Focus input
        setTimeout(() => instructionEl.focus(), 50);

        instructionEl.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                this.generate(instructionEl.value, generateBtn);
            }
        });

        const generateBtn = new Setting(contentEl)
            .addButton((btn) =>
                btn
                    .setButtonText("Generate")
                    .setCta()
                    .onClick(() => {
                        this.generate(instructionEl.value, btn.buttonEl);
                    })
            ).controlEl.querySelector('button') as HTMLButtonElement;
    }

    async generate(instruction: string, btn: HTMLButtonElement) {
        if (!instruction.trim()) {
            new Notice("Please enter an instruction.");
            return;
        }

        const originalText = btn.innerText;
        btn.innerText = "Generating...";
        btn.disabled = true;

        try {
            const result = await geminiService.rewrite(this.selectedText, instruction, this.context);
            this.onSubmit(result);
            this.close();
        } catch (error) {
            new Notice("Generation failed Check console for details.");
            console.error("Rewrite error:", error);
            btn.innerText = originalText;
            btn.disabled = false;
        }
    }

    onClose() {
        const { contentEl } = this;
        contentEl.empty();
    }
}
