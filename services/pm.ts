import { TrelloBoard, TrelloList, TrelloLabel, AsanaWorkspace, AsanaProject } from '../types';

// --- Trello Service ---

const trelloApiBase = 'https://api.trello.com/1';

const base64ToBlob = (base64: string, contentType = '', sliceSize = 512) => {
    const byteCharacters = atob(base64);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
        const slice = byteCharacters.slice(offset, offset + sliceSize);
        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
            byteNumbers[i] = slice.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        byteArrays.push(byteArray);
    }
    return new Blob(byteArrays, {type: contentType});
}


export const getTrelloBoards = async (apiKey: string, token: string): Promise<TrelloBoard[]> => {
    const url = `${trelloApiBase}/members/me/boards?key=${apiKey}&token=${token}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch Trello boards. Check credentials.');
    return response.json();
};

export const getTrelloLists = async (apiKey: string, token: string, boardId: string): Promise<TrelloList[]> => {
    const url = `${trelloApiBase}/boards/${boardId}/lists?key=${apiKey}&token=${token}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch Trello lists.');
    return response.json();
};

export const getTrelloLabels = async (apiKey: string, token: string, boardId: string): Promise<TrelloLabel[]> => {
    const url = `${trelloApiBase}/boards/${boardId}/labels?key=${apiKey}&token=${token}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch Trello labels.');
    return response.json();
};

export const createTrelloCard = async (
    apiKey: string, token: string, listId: string, name: string, desc: string, due: string | null,
    labels: string[], boardId: string, subtasks: { name: string, items: string[] } | null,
    imageBase64: string | null, attachImage: boolean
): Promise<any> => {
    const getOrCreateLabelIds = async (labelNames: string[]) => {
        if (!labelNames || labelNames.length === 0) return [];
        const existingLabels = await getTrelloLabels(apiKey, token, boardId);
        const labelMap = new Map(existingLabels.map(l => [l.name.toLowerCase(), l.id]));
        const labelIds: string[] = [];
        for (const name of labelNames) {
            if (labelMap.has(name.toLowerCase())) {
                labelIds.push(labelMap.get(name.toLowerCase())!);
            } else {
                const trelloColors = ['green', 'yellow', 'orange', 'red', 'purple', 'blue', 'sky', 'lime', 'pink', 'black'];
                const randomColor = trelloColors[Math.floor(Math.random() * trelloColors.length)];
                const createUrl = `${trelloApiBase}/labels?name=${encodeURIComponent(name)}&color=${randomColor}&idBoard=${boardId}&key=${apiKey}&token=${token}`;
                const res = await fetch(createUrl, { method: 'POST' });
                const newLabel = await res.json();
                labelIds.push(newLabel.id);
            }
        }
        return labelIds;
    };

    const labelIds = await getOrCreateLabelIds(labels);
    let url = `${trelloApiBase}/cards?idList=${listId}&key=${apiKey}&token=${token}&name=${encodeURIComponent(name)}&desc=${encodeURIComponent(desc)}&idLabels=${labelIds.join(',')}`;
    if (due) url += `&due=${encodeURIComponent(due)}`;

    const response = await fetch(url, { method: 'POST' });
    if (!response.ok) throw new Error(await response.text());
    const card = await response.json();

    if (subtasks && subtasks.items.length > 0) {
        const checklistUrl = `${trelloApiBase}/checklists?idCard=${card.id}&name=${encodeURIComponent(subtasks.name)}&key=${apiKey}&token=${token}`;
        const checklistRes = await fetch(checklistUrl, { method: 'POST' });
        const checklist = await checklistRes.json();
        for (const item of subtasks.items) {
            const itemUrl = `${trelloApiBase}/checklists/${checklist.id}/checkItems?name=${encodeURIComponent(item)}&key=${apiKey}&token=${token}`;
            await fetch(itemUrl, { method: 'POST' });
        }
    }

    if (imageBase64 && attachImage) {
        const attachmentUrl = `${trelloApiBase}/cards/${card.id}/attachments?key=${apiKey}&token=${token}`;
        const blob = base64ToBlob(imageBase64, 'image/png');
        const formData = new FormData();
        formData.append('file', blob, 'task-image.png');
        await fetch(attachmentUrl, { method: 'POST', body: formData });
    }

    return card;
};


// --- Asana Service ---

const asanaApiBase = 'https://app.asana.com/api/1.0';

const callAsanaAPI = async (pat: string, endpoint: string, options: RequestInit = {}) => {
    const headers = {
        'Authorization': `Bearer ${pat}`,
        'Accept': 'application/json',
        // Let browser set Content-Type for FormData
        ...(options.body instanceof FormData ? {} : {'Content-Type': 'application/json'}),
        ...options.headers,
    };

    const response = await fetch(`${asanaApiBase}${endpoint}`, { ...options, headers });
    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.errors?.[0]?.message || 'Asana API error');
    }
    // Asana can return 204 No Content on success
    if (response.status === 204) return null;
    return response.json();
};

export const getAsanaWorkspaces = async (pat: string): Promise<AsanaWorkspace[]> => {
    const { data } = await callAsanaAPI(pat, '/workspaces');
    return data;
};

export const getAsanaProjects = async (pat: string, workspaceGid: string): Promise<AsanaProject[]> => {
    const { data } = await callAsanaAPI(pat, `/projects?workspace=${workspaceGid}`);
    return data;
};

export const createAsanaTask = async (
    pat: string, projectGid: string, name: string, notes: string, dueOn: string | null,
    subtasks: { name: string, items: string[] } | null, imageBase64: string | null, attachImage: boolean
): Promise<any> => {
    const taskData: any = {
        name,
        html_notes: `<body>${notes.replace(/\n/g, '<br>')}</body>`,
        projects: [projectGid],
    };
    if (dueOn) taskData.due_on = dueOn;

    const { data: createdTask } = await callAsanaAPI(pat, '/tasks?opt_fields=name,gid', {
        method: 'POST',
        body: JSON.stringify({ data: taskData })
    });

    if (subtasks && subtasks.items.length > 0) {
        for (const item of subtasks.items) {
            await callAsanaAPI(pat, `/tasks/${createdTask.gid}/subtasks`, {
                method: 'POST',
                body: JSON.stringify({ data: { name: item } })
            });
        }
    }

    if (imageBase64 && attachImage) {
        const blob = base64ToBlob(imageBase64, 'image/png');
        const formData = new FormData();
        formData.append('file', blob, 'task-image.png');
        await callAsanaAPI(pat, `/tasks/${createdTask.gid}/attachments`, {
            method: 'POST',
            body: formData,
        });
    }

    return createdTask;
};