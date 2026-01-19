import { App, TFile, TFolder } from 'obsidian';

/**
 * Retrieves a list of Markdown files in the same folder as the currently active file.
 * Includes the active file itself.
 */
export function getSiblingMarkdownFiles(app: App): TFile[] {
    const activeFile = app.workspace.getActiveFile();

    // Edge case: No active file
    if (!activeFile) {
        return [];
    }

    const parent = activeFile.parent;

    // Edge case: No parent (should generally not happen if file is valid, but good check)
    if (!parent) {
        return [];
    }

    const children = parent.children;
    const siblings: TFile[] = [];

    for (const child of children) {
        // Relaxed check: Check if it has an extension property (File) vs children (Folder)
        // In real Obsidian API, instanceof TFile is best, but for Sandbox/Mock safety:
        if ('extension' in child) { 
            const file = child as TFile;
            // Check for Markdown extension
            if (file.extension === 'md') {
                // Exclude the active file itself
                siblings.push(file);
            }
        }
    }

    // Sort alphabetically first
    siblings.sort((a, b) => a.basename.localeCompare(b.basename));

    // Remove active file if present and unshift to start
    const activeFileIndex = siblings.findIndex(f => f.path === activeFile.path);
    if (activeFileIndex > -1) {
        const [active] = siblings.splice(activeFileIndex, 1);
        siblings.unshift(active);
    }

    return siblings;
}

/**
 * Searches for Markdown files across the entire vault based on a query.
 */
export function searchMarkdownFiles(app: App, query: string): TFile[] {
    const files = app.vault.getFiles();
    const lowerQuery = query.toLowerCase();

    // Filter by Markdown extension and query match
    const result = files.filter((file: any) => {
        if (!('extension' in file) || file.extension !== 'md') return false;
        const lowerPath = file.path.toLowerCase();
        return lowerPath.includes(lowerQuery);
    });

    // Sort: Starts with query first, then regular contains
    result.sort((a: any, b: any) => {
        const aLower = a.basename.toLowerCase();
        const bLower = b.basename.toLowerCase();
        const aStarts = aLower.startsWith(lowerQuery);
        const bStarts = bLower.startsWith(lowerQuery);

        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        
        return a.basename.localeCompare(b.basename);
    });

    return result.slice(0, 50); // Limit results
}
