export class TAbstractFile {
    path: string;
    parent: TFolder | null;
    name: string;
    
    constructor(name: string, parent: TFolder | null) {
        this.name = name;
        this.parent = parent;
        this.path = parent ? `${parent.path}/${name}` : name;
    }
}

export class TFile extends TAbstractFile {
    extension: string;
    basename: string;
    
    constructor(name: string, parent: TFolder | null) {
        super(name, parent);
        this.extension = name.split('.').pop() || '';
        this.basename = name.replace('.' + this.extension, '');
    }
}

export class TFolder extends TAbstractFile {
    children: TAbstractFile[] = [];
    
    constructor(name: string, parent: TFolder | null) {
        super(name, parent);
    }
}

// Setup Mock File System
const rootFolder = new TFolder('/', null);
const notesFolder = new TFolder('Notes', rootFolder);
rootFolder.children.push(notesFolder);

const activeFile = new TFile('ActiveFile.md', notesFolder);
const sibling1 = new TFile('Sibling1.md', notesFolder);
const sibling2 = new TFile('Sibling2.md', notesFolder);
const imageFile = new TFile('Image.png', notesFolder); // Should be ignored

notesFolder.children.push(activeFile, sibling1, sibling2, imageFile);

// Additional mock files for Global Search
const otherFolder = new TFolder('Projects', rootFolder);
const projectFile1 = new TFile('ProjectA.md', otherFolder);
const projectFile2 = new TFile('ProjectBeta.md', otherFolder);
const archiveFile = new TFile('Archive2023.md', otherFolder);
otherFolder.children.push(projectFile1, projectFile2, archiveFile);

export class MarkdownView {
    editor: any;
    file: TFile | null;

    constructor() {
        this.editor = {
            getSelection: () => '',
            getValue: () => 'This is mock file content from the Sandbox environment.',
            replaceSelection: (text: string) => console.log('Replace selection:', text),
            getCursor: () => ({ line: 0, ch: 0 }),
            replaceRange: (text: string, from: any) => console.log('Replace range:', text, from)
        };
        this.file = activeFile;
    }
}

export class App {
    workspace: any;
    vault: any;
    
    metadataCache: any;

    constructor() {
        this.workspace = {
            getActiveViewOfType: () => new MarkdownView(),
            getActiveFile: () => activeFile,
            openLinkText: (linktext: string, sourcePath: string) => {
                console.log(`[Mock] Opening link: ${linktext} from ${sourcePath}`);
                alert(`[Mock] Opened file: ${linktext}`);
            }
        };
        this.vault = {
            getRoot: () => rootFolder,
            getFiles: () => {
                // Flatten all files for mock global search
                return [activeFile, sibling1, sibling2, projectFile1, projectFile2, archiveFile];
            },
            read: async (file: TFile) => {
                if (file.name === 'Sibling1.md') return 'Content of Sibling 1.\nImportant details about project A.';
                if (file.name === 'Sibling2.md') return 'Content of Sibling 2.\nMeeting notes from yesterday.';
                return `Content of ${file.name}`;
            }
        };
        this.metadataCache = {
            getFirstLinkpathDest: (linkpath: string, sourcePath: string) => {
                // Mock resolution logic
                if (linkpath === 'Sibling1' || linkpath === 'Sibling1.md') return sibling1;
                if (linkpath === 'Sibling2' || linkpath === 'Sibling2.md') return sibling2;
                return null;
            }
        };
    }
}

export class Plugin {
    onload() {}
    onunload() {}
}

export class Modal {
    constructor() {}
    open() {}
    close() {}
}

export class Notice {
    constructor(message: string) {
        console.log('[Notice]', message);
    }
}

export const requestUrl = async (params: any) => {
    console.log('[requestUrl]', params);
    return { status: 200, text: '', json: {} };
};
