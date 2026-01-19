type GeminiEventType = 'new_prompt';

interface GeminiEvent {
    type: GeminiEventType;
    payload: string;
}

type Listener = (event: GeminiEvent) => void;

class EventBus {
    private listeners: Listener[] = [];

    subscribe(listener: Listener) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    emit(type: GeminiEventType, payload: string) {
        this.listeners.forEach(listener => listener({ type, payload }));
    }
}

export const geminiEvents = new EventBus();
