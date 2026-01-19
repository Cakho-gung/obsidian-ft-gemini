import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { ChatView } from '../../src/ui/ChatView';
import '../../main.css';
import { geminiService } from '../../src/services/gemini';

import { App } from './mock-obsidian';

// Initialize with Mock Data for Sandbox by default
geminiService.setApiKey('MOCK_KEY');

// Use the robust App mock from mock-obsidian which includes file system simulation
const mockApp = new App();

const SandboxApp = () => {
    const [apiKey, setApiKey] = useState('');
    const [model, setModel] = useState('gemini-1.5-flash');
    const [availableModels, setAvailableModels] = useState<string[]>(['gemini-1.5-flash', 'gemini-1.5-pro']);
    const [isFetching, setIsFetching] = useState(false);

    const handleApply = () => {
        if (apiKey) geminiService.setApiKey(apiKey);
        geminiService.setModel(model);
        console.log("Applied Sandbox Settings:", { apiKey: apiKey ? '***' : 'MOCK', model });
        alert(`Settings Applied!\nModel: ${model}`);
    };

    const handleFetchModels = async () => {
        if (!apiKey) {
            alert("Please enter an API Key first.");
            return;
        }
        setIsFetching(true);
        try {
            // Ensure key is set in service before fetching
            geminiService.setApiKey(apiKey);
            const models = await geminiService.fetchModels();
            setAvailableModels(models);
            alert(`Found ${models.length} models.`);
        } catch (error) {
            console.error(error);
            alert("Failed to fetch models. Check console for details.");
        } finally {
            setIsFetching(false);
        }
    };

    return (
        <div style={{ display: 'flex', height: '100%', width: '100%', overflow: 'hidden' }}>
            {/* Sidebar for Configuration */}
            <div style={{ 
                width: '300px', 
                borderRight: '1px solid var(--background-modifier-border)', 
                background: 'var(--background-secondary)', 
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
            }}>
                <h3 style={{ margin: '0 0 8px 0', color: 'var(--text-normal)' }}>Configuration</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.9em', color: 'var(--text-muted)' }}>API Key</label>
                    <input 
                        type="password" 
                        placeholder="Enter API Key" 
                        value={apiKey} 
                        onChange={e => setApiKey(e.target.value)}
                        style={{ 
                            background: 'var(--background-primary)', 
                            color: 'var(--text-normal)', 
                            border: '1px solid var(--background-modifier-border)', 
                            padding: '8px',
                            borderRadius: '4px'
                        }}
                    />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.9em', color: 'var(--text-muted)' }}>Model</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <select 
                            value={model} 
                            onChange={e => setModel(e.target.value)}
                            style={{ 
                                flex: 1,
                                background: 'var(--background-primary)', 
                                color: 'var(--text-normal)', 
                                border: '1px solid var(--background-modifier-border)', 
                                padding: '8px',
                                borderRadius: '4px'
                            }}
                        >
                            {availableModels.map(m => (
                                <option key={m} value={m}>{m}</option>
                            ))}
                        </select>
                        <button 
                            onClick={handleFetchModels} 
                            disabled={isFetching}
                            title="Fetch Models from API"
                            style={{
                                background: 'var(--background-modifier-hover)',
                                border: '1px solid var(--background-modifier-border)',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                padding: '0 8px',
                                color: 'var(--text-normal)'
                            }}
                        >
                           ↻
                        </button>
                    </div>
                </div>

                <button 
                    onClick={handleApply}
                    style={{
                        background: 'var(--interactive-accent)',
                        color: 'var(--text-on-accent)',
                        border: 'none',
                        padding: '10px',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        marginTop: 'auto'
                    }}
                >
                    Apply Settings
                </button>
            </div>

            {/* Main Content Area */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                <ChatView app={mockApp as any} />
            </div>
        </div>
    );
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SandboxApp />
  </React.StrictMode>
);
