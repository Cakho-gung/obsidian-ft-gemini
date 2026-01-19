import { GoogleGenerativeAI } from "@google/generative-ai";

export interface ChatMessage {
    id: string;
    role: 'user' | 'model';
    text: string;
}

export class GeminiService {
    private genAI: GoogleGenerativeAI | null = null;
    private apiKey: string = '';
    private modelName: string = 'gemini-1.5-flash';
    private systemPrompt: string = '';
    private isMock: boolean = false;
    private instanceId: string;

    constructor() {
        this.instanceId = Math.random().toString(36).substring(7);
        console.log(`[GeminiService] Initialized: ${this.instanceId}`);
        // Default to mock if no API key is set initially, or handled by the caller
    }

    setApiKey(key: string) {
        console.log(`[GeminiService:${this.instanceId}] setApiKey`);
        this.apiKey = key;
        if (!key || key === 'MOCK_KEY') {
            this.isMock = true;
            this.genAI = null;
        } else {
            this.isMock = false;
            this.genAI = new GoogleGenerativeAI(key);
        }
    }

    setModel(modelName: string) {
        console.log(`[GeminiService:${this.instanceId}] setModel: ${modelName}`);
        this.modelName = modelName;
    }

    setSystemPrompt(prompt: string) {
        this.systemPrompt = prompt;
    }

    async generateContent(prompt: string): Promise<string> {
        if (this.isMock) {
            return this.mockResponse(prompt);
        }
        if (!this.genAI) throw new Error("API Key not set");

        try {
            const model = this.genAI.getGenerativeModel({ 
                model: this.modelName,
                systemInstruction: this.systemPrompt
            });
            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text();
        } catch (error) {
            console.error("Gemini API Error:", error);
            throw new Error("Failed to generate content. Check your API Key and Network.");
        }
    }

    private mapToGeminiHistory(messages: ChatMessage[]): any[] {
        return messages.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }]
        }));
    }

    async *streamGenerateContent(prompt: string, history: ChatMessage[] = []): AsyncGenerator<string, void, unknown> {
        if (this.isMock) {
            yield* this.mockStreamResponse(prompt);
            return;
        }
        if (!this.genAI) throw new Error("API Key not set");

        try {
            const modelConfig: any = { 
                model: this.modelName,
            };
            if (this.systemPrompt) {
                modelConfig.systemInstruction = this.systemPrompt;
            }
            const model = this.genAI.getGenerativeModel(modelConfig);

            const chatHistory = this.mapToGeminiHistory(history);
            
            const chat = model.startChat({
                history: chatHistory
            });

            const result = await chat.sendMessageStream(prompt);

            for await (const chunk of result.stream) {
                const chunkText = chunk.text();
                yield chunkText;
            }
        } catch (error: any) {
            console.error("Gemini API stream Error:", error);
            const errorMessage = error.message || "Unknown error";
            throw new Error(`Gemini API Error: ${errorMessage}`);
        }
    }

    private mockResponse(prompt: string): Promise<string> {
        return new Promise(resolve => {
            setTimeout(() => {
                resolve(`[MOCK ${this.modelName}] You said: "${prompt}". This is a fake response from Gemini.`);
            }, 1000);
        });
    }

    private async *mockStreamResponse(prompt: string): AsyncGenerator<string, void, unknown> {
        const response = `[MOCK STREAM ${this.modelName}] You said: "${prompt}". Let me think about that... Here is a long response to test streaming capabilities.`;
        const words = response.split(' ');
        for (const word of words) {
            await new Promise(resolve => setTimeout(resolve, 100)); // Simulate delay
            yield word + ' ';
        }
    }

    async fetchModels(): Promise<string[]> {
        if (this.isMock) {
            return ['mock-model-1', 'mock-model-2'];
        }
        if (!this.apiKey) throw new Error("API Key not set");

        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${this.apiKey}`);
            if (!response.ok) {
                throw new Error(`Failed to fetch models: ${response.statusText}`);
            }
            const data = await response.json();
            return (data.models || [])
                .filter((m: any) => m.supportedGenerationMethods?.includes('generateContent'))
                .map((m: any) => m.name.replace('models/', ''));
        } catch (error) {
            console.error("Failed to fetch models", error);
            throw error;
        }
    }

    async rewrite(originalText: string, instruction: string, context?: string): Promise<string> {
        let prompt = "";
        if (originalText) {
            // Scenario A: Rewrite selected text (Isolated)
            prompt = `Original Text: ${originalText}\nUser Instruction: ${instruction}\nTask: Rewrite the original text following the instruction. Return ONLY the result text, no extra conversational filler.`;
        } else {
            // Scenario B: Write new text (Contextual)
            prompt = `Background Context:\n${context || ''}\n\nUser Instruction: ${instruction}\nTask: Write text following the instruction. Return ONLY the result text, no extra conversational filler.`;
        }
        return this.generateContent(prompt);
    }
}

export const geminiService = new GeminiService();
