import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useApp } from '../App';
import { TaskData, SubtaskData, TrelloBoard, TrelloList, TrelloLabel, AsanaWorkspace, AsanaProject, WizardStatus } from '../types';
import { ocrImage, generateTaskFromContent, generateSubtasksFromTask, generateLabelsForTask } from '../services/gemini';
import { getTrelloBoards, getTrelloLists, getTrelloLabels, createTrelloCard, createAsanaTask, getAsanaWorkspaces, getAsanaProjects } from '../services/pm';
import { Settings } from './Settings';
import { Loader } from './common/ui';

interface MainViewProps {
    onOpenWizard: (provider: 'trello' | 'asana') => void;
}

const MainView: React.FC<MainViewProps> = ({ onOpenWizard }) => {
    const { profile } = useApp();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    // UI State
    const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageBase64, setImageBase64] = useState<string | null>(null);
    const [textInput, setTextInput] = useState('');
    const [attachImage, setAttachImage] = useState(true);

    // Data State
    const [generatedTask, setGeneratedTask] = useState<TaskData | null>(null);
    
    // Destination State
    const [boards, setBoards] = useState<TrelloBoard[]>([]);
    const [lists, setLists] = useState<TrelloList[]>([]);
    const [boardLabels, setBoardLabels] = useState<TrelloLabel[]>([]);
    const [selectedBoard, setSelectedBoard] = useState('');
    const [selectedList, setSelectedList] = useState('');

    const [workspaces, setWorkspaces] = useState<AsanaWorkspace[]>([]);
    const [projects, setProjects] = useState<AsanaProject[]>([]);
    const [selectedWorkspace, setSelectedWorkspace] = useState('');
    const [selectedProject, setSelectedProject] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Initial data fetching
    useEffect(() => {
        if (!profile) return;
        if (profile.sync_provider === 'trello' && profile.trello_api_key && profile.trello_api_token) {
            getTrelloBoards(profile.trello_api_key, profile.trello_api_token).then(setBoards);
            setSelectedBoard(profile.trello_board_id || '');
        } else if (profile.sync_provider === 'asana' && profile.asana_pat) {
            getAsanaWorkspaces(profile.asana_pat).then(setWorkspaces);
            setSelectedWorkspace(profile.asana_workspace_gid || '');
        }
    }, [profile]);
    
    // Fetch lists when board changes
    useEffect(() => {
        if (profile?.sync_provider === 'trello' && selectedBoard && profile.trello_api_key && profile.trello_api_token) {
            getTrelloLists(profile.trello_api_key, profile.trello_api_token, selectedBoard).then(lists => {
                setLists(lists);
                if (profile.trello_board_id === selectedBoard && profile.trello_list_id) {
                    setSelectedList(profile.trello_list_id);
                } else if (lists.length > 0) {
                    setSelectedList(lists[0].id)
                } else {
                    setSelectedList('');
                }
            });
            getTrelloLabels(profile.trello_api_key, profile.trello_api_token, selectedBoard).then(setBoardLabels);
        }
    }, [selectedBoard, profile]);

    // Fetch projects when workspace changes
    useEffect(() => {
        if (profile?.sync_provider === 'asana' && selectedWorkspace && profile.asana_pat) {
            getAsanaProjects(profile.asana_pat, selectedWorkspace).then(projects => {
                setProjects(projects);
                if (profile.asana_workspace_gid === selectedWorkspace && profile.asana_project_gid) {
                    setSelectedProject(profile.asana_project_gid);
                } else if (projects.length > 0) {
                    setSelectedProject(projects[0].gid);
                } else {
                    setSelectedProject('');
                }
            });
        }
    }, [selectedWorkspace, profile]);

    const handleImageChange = (file: File) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const result = e.target?.result as string;
            setImagePreview(result);
            setImageBase64(result.split(',')[1]);
        };
        reader.readAsDataURL(file);
    };

    const handlePaste = (event: React.ClipboardEvent) => {
        const items = event.clipboardData.items;
        for (const item of items) {
            if (item.type.indexOf('image') !== -1) {
                const file = item.getAsFile();
                if (file) handleImageChange(file);
                break;
            }
        }
    };

    const removeImage = () => {
        setImagePreview(null);
        setImageBase64(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleGenerateTask = async () => {
        if (!imageBase64 && !textInput) {
            setMessage({ text: 'Please add an image or some text.', type: 'error' });
            return;
        }
        // Fix: Per coding guidelines, removed check for user-provided Gemini API key.
        
        setIsLoading(true);
        setMessage(null);
        setGeneratedTask(null);

        try {
            let combinedText = textInput;
            if (imageBase64) {
                // Fix: Per coding guidelines, removed API key argument.
                const extractedText = await ocrImage(imageBase64);
                combinedText = [textInput, extractedText].filter(Boolean).join('\n\n');
            }

            if (!combinedText) throw new Error("Could not find any text to process.");

            // Fix: Per coding guidelines, removed API key argument.
            const task = await generateTaskFromContent(combinedText, imageBase64, profile?.custom_prompt_add_on);
            setGeneratedTask(task);

        } catch (e: any) {
            setMessage({ text: e.message, type: 'error' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="container mx-auto p-4 sm:p-6 md:p-8 max-w-3xl">
            <header className="text-center mb-8 relative">
                <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">Task-from-Image Sync</h1>
                <p className="text-gray-600 mt-2">Turn any picture into a task using AI.</p>
                <button onClick={() => setIsSettingsOpen(true)} className="absolute top-0 right-0 p-2 text-gray-500 hover:text-gray-800" title="Settings">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </button>
            </header>

            <main className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg space-y-6">
                {/* Destination */}
                <div className="space-y-4">
                     <h2 className="text-xl font-semibold text-gray-800 border-b pb-2">{profile?.sync_provider === 'trello' ? 'Trello' : 'Asana'} Destination</h2>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {profile?.sync_provider === 'trello' ? (
                            <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Board</label>
                                <select value={selectedBoard} onChange={e => setSelectedBoard(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm">
                                    <option value="">Select a board</option>
                                    {boards.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">List</label>
                                <select value={selectedList} onChange={e => setSelectedList(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm" disabled={!selectedBoard}>
                                    <option value="">Select a list</option>
                                    {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                                </select>
                            </div>
                            </>
                        ) : (
                             <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Workspace</label>
                                <select value={selectedWorkspace} onChange={e => setSelectedWorkspace(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm">
                                    <option value="">Select a workspace</option>
                                    {workspaces.map(w => <option key={w.gid} value={w.gid}>{w.name}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Project</label>
                                <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm" disabled={!selectedWorkspace}>
                                    <option value="">Select a project</option>
                                    {projects.map(p => <option key={p.gid} value={p.gid}>{p.name}</option>)}
                                </select>
                            </div>
                            </>
                        )}
                     </div>
                </div>

                {/* Input */}
                <div className="space-y-4 pt-6 border-t" onPaste={handlePaste}>
                    <h2 className="text-xl font-semibold text-gray-800 border-b pb-2">1. Add Content</h2>
                    <div>
                        <p className="text-center text-gray-500 text-sm">Upload a file, use your camera, or paste an image.</p>
                        <label className="mt-2 flex-1 cursor-pointer w-full text-center text-sm text-gray-500 p-4 border-2 border-dashed rounded-lg hover:bg-gray-50">
                            <input type="file" ref={fileInputRef} onChange={e => e.target.files && handleImageChange(e.target.files[0])} accept="image/*" className="hidden" />
                            Click to Upload File
                        </label>
                        {imagePreview && (
                            <div className="text-center relative inline-block mx-auto mt-4">
                                <img src={imagePreview} alt="Preview" className="max-w-full h-auto mx-auto rounded-lg shadow-md max-h-64" />
                                <button onClick={removeImage} title="Remove image" className="absolute -top-2 -right-2 bg-black bg-opacity-60 text-white rounded-full w-7 h-7 flex items-center justify-center font-bold border-2 border-white">&times;</button>
                                <div className="mt-2 text-center">
                                    <input type="checkbox" id="attach-image" checked={attachImage} onChange={e => setAttachImage(e.target.checked)} className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"/>
                                    <label htmlFor="attach-image" className="ml-2 text-sm text-gray-600">Attach Image to Task</label>
                                </div>
                            </div>
                        )}
                    </div>
                     <div className="relative flex py-2 items-center"><div className="flex-grow border-t border-gray-300"></div><span className="flex-shrink mx-4 text-gray-500 font-semibold">OR</span><div className="flex-grow border-t border-gray-300"></div></div>
                    <div>
                         <label htmlFor="text-input" className="block text-sm font-medium text-gray-700 mb-1">Paste your text here</label>
                         <textarea id="text-input" rows={5} value={textInput} onChange={e => setTextInput(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm" placeholder="e.g., Meeting with the marketing team tomorrow at 10am..."></textarea>
                    </div>
                    <button onClick={handleGenerateTask} disabled={isLoading} className="w-full mt-4 bg-indigo-600 text-white font-semibold py-3 px-4 rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-indigo-400 flex justify-center">{isLoading ? <Loader color="white" /> : "Generate Task"}</button>
                </div>

                {/* Results */}
                {message && <p className={`text-center p-2 text-sm rounded-lg ${message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{message.text}</p>}

                {generatedTask && <TaskResult task={generatedTask} imageBase64={imageBase64} attachImage={attachImage} destination={{type: profile?.sync_provider || 'trello', boardId: selectedBoard, listId: selectedList, workspaceGid: selectedWorkspace, projectGid: selectedProject}} labels={boardLabels} onNewMessage={setMessage} />}
            
            </main>
            <Settings isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onReconnect={(p) => {setIsSettingsOpen(false); onOpenWizard(p)}} />
        </div>
    );
};

// TaskResult Component
interface TaskResultProps {
    task: TaskData;
    imageBase64: string | null;
    attachImage: boolean;
    destination: {type: 'trello' | 'asana', boardId: string, listId: string, workspaceGid: string, projectGid: string};
    labels: TrelloLabel[];
    onNewMessage: (msg: {text: string, type: 'success' | 'error'} | null) => void;
}

const TaskResult: React.FC<TaskResultProps> = ({ task, imageBase64, attachImage, destination, labels, onNewMessage }) => {
    const { profile } = useApp();
    const [title, setTitle] = useState(task.title);
    const [description, setDescription] = useState(task.description);
    const [dueDate, setDueDate] = useState(task.dueDate ? new Date(new Date(task.dueDate).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
    const [labelInput, setLabelInput] = useState('');
    const [showLabels, setShowLabels] = useState(false);
    const [subtasks, setSubtasks] = useState<{name: string, items: string[]}|null>(null);
    const [isSubtaskLoading, setIsSubtaskLoading] = useState(false);
    const [isLabelLoading, setIsLabelLoading] = useState(false);
    const [isSending, setIsSending] = useState(false);

    const handleGenerateSubtasks = async () => {
        setIsSubtaskLoading(true);
        try {
            // Fix: Per coding guidelines, removed API key argument.
            const result = await generateSubtasksFromTask(title, description, profile?.custom_prompt_add_on);
            setSubtasks({name: result.checklistName, items: result.items});
        } catch (e: any) {
             onNewMessage({ text: `Subtask generation failed: ${e.message}`, type: 'error' });
        } finally {
            setIsSubtaskLoading(false);
        }
    };

    const handleSuggestLabels = async () => {
        setIsLabelLoading(true);
         try {
            // Fix: Per coding guidelines, removed API key argument.
            const result = await generateLabelsForTask(title, description, profile?.custom_prompt_add_on);
            const currentLabels = labelInput.split(',').map(l => l.trim()).filter(Boolean);
            const newLabels = [...new Set([...currentLabels, ...result])];
            setLabelInput(newLabels.join(', '));
        } catch (e: any) {
             onNewMessage({ text: `Label suggestion failed: ${e.message}`, type: 'error' });
        } finally {
            setIsLabelLoading(false);
        }
    }

    const handleSend = async () => {
        onNewMessage(null);
        if (destination.type === 'trello' && (!destination.listId || !profile?.trello_api_key || !profile.trello_api_token)) {
            onNewMessage({ text: 'Please select a Trello board and list.', type: 'error' });
            return;
        }
        if (destination.type === 'asana' && (!destination.projectGid || !profile?.asana_pat)) {
            onNewMessage({ text: 'Please select an Asana workspace and project.', type: 'error' });
            return;
        }
        setIsSending(true);
        try {
            const metadata = `\n\n---\n*Generated on: ${new Date().toLocaleString()} | Source: ${imageBase64 ? 'Image' : 'Text'}*`;
            const fullDesc = description + metadata;

            if (destination.type === 'trello') {
                const card = await createTrelloCard(
                    profile!.trello_api_key!, profile!.trello_api_token!, destination.listId, title, fullDesc, dueDate, 
                    labelInput.split(',').map(l=>l.trim()).filter(Boolean), destination.boardId, subtasks, imageBase64, attachImage
                );
                onNewMessage({ text: `Successfully created Trello card: "${card.name}"`, type: 'success' });
            } else { // Asana
                 const task = await createAsanaTask(
                    profile!.asana_pat!, destination.projectGid, title, fullDesc, dueDate ? dueDate.split('T')[0] : null,
                    subtasks, imageBase64, attachImage
                 );
                 onNewMessage({ text: `Successfully created Asana task: "${task.name}"`, type: 'success' });
            }
        } catch (e: any) {
            onNewMessage({ text: e.message, type: 'error' });
        } finally {
            setIsSending(false);
        }
    };
    
    const handleAddToCalendar = () => {
        let url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&ctz=${encodeURIComponent(profile?.timezone || 'UTC')}`;
        if (dueDate) {
            const startDate = new Date(dueDate);
            const endDate = new Date(startDate.getTime() + 3600000); // 1 hour later
            const format = (d: Date) => d.toISOString().replace(/[-:.]/g, '').slice(0, -1);
            url += `&dates=${format(startDate)}/${format(endDate)}`;
        }
        url += `&details=${encodeURIComponent(description)}`;
        if (task.attendees && task.attendees.length > 0) {
            url += `&add=${encodeURIComponent(task.attendees.join(','))}`;
        }
        window.open(url, '_blank');
    };

    return (
        <div className="space-y-4 pt-6 border-t">
            <h2 className="text-xl font-semibold text-gray-800 border-b pb-2">2. Generated Task</h2>
            <div>
                <label className="block text-sm font-medium text-gray-700">Task Title</label>
                <input type="text" value={title} onChange={e => setTitle(e.target.value)} className="mt-1 w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm" />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Task Description</label>
                <textarea rows={4} value={description} onChange={e => setDescription(e.target.value)} className="mt-1 w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm"></textarea>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Due Date</label>
                <input type="datetime-local" value={dueDate} onChange={e => setDueDate(e.target.value)} className="mt-1 w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm" />
            </div>
            
            {destination.type === 'trello' && (
                <div className="relative">
                    <label className="block text-sm font-medium text-gray-700">Labels</label>
                    <div className="flex items-center gap-2">
                        <input type="text" value={labelInput} onChange={e => setLabelInput(e.target.value)} placeholder="Add new or select existing..." className="flex-grow mt-1 w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm" />
                        <button onClick={() => setShowLabels(!showLabels)} className="mt-1 text-sm font-semibold py-2 px-4 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">Show</button>
                    </div>
                     {showLabels && (
                         <div className="absolute z-10 w-full mt-1 max-h-40 overflow-y-auto p-2 border rounded-md bg-white shadow-lg">
                             {labels.length > 0 ? labels.map(label => (
                                 <div key={label.id} onClick={() => { setLabelInput(prev => [...new Set([...prev.split(',').map(l=>l.trim()), label.name])].filter(Boolean).join(', ')); setShowLabels(false); }} className="p-2 hover:bg-gray-100 cursor-pointer flex items-center">
                                     <div className="w-4 h-4 rounded-sm mr-2" style={{backgroundColor: label.color}}></div><span>{label.name}</span>
                                 </div>
                             )) : <div className="text-xs text-gray-500 p-2">No existing labels on this board.</div>}
                         </div>
                    )}
                    <button onClick={handleSuggestLabels} disabled={isLabelLoading} className="w-full mt-2 text-sm font-semibold py-2 px-4 rounded-lg bg-fuchsia-100 text-fuchsia-700 hover:bg-fuchsia-200 flex justify-center items-center gap-2">
                       {isLabelLoading ? <Loader/> : <>✨ Suggest Labels</>}
                    </button>
                </div>
            )}
            
            <button onClick={handleGenerateSubtasks} disabled={isSubtaskLoading} className="w-full mt-2 text-sm font-semibold py-2 px-4 rounded-lg bg-teal-100 text-teal-700 hover:bg-teal-200 flex justify-center items-center gap-2">
                {isSubtaskLoading ? <Loader/> : <>✨ Generate Subtasks</>}
            </button>
            {subtasks && (
                <div className="mt-4 space-y-2">
                    <input type="text" value={subtasks.name} onChange={e => setSubtasks({...subtasks, name: e.target.value})} className="w-full mb-2 px-3 py-2 bg-gray-50 border border-gray-300 rounded-md shadow-sm" />
                    <ul className="space-y-2 list-inside">
                    {subtasks.items.map((item, index) => (
                        <li key={index} className="flex items-center bg-gray-50 p-2 rounded-md gap-2">
                            <input type="checkbox" className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                            <input type="text" value={item} onChange={e => {
                                const newItems = [...subtasks.items];
                                newItems[index] = e.target.value;
                                setSubtasks({...subtasks, items: newItems});
                            }} className="w-full bg-transparent focus:outline-none" />
                        </li>
                    ))}
                    </ul>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4 border-t">
                <button onClick={handleAddToCalendar} className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg shadow-md hover:bg-blue-700 flex items-center justify-center gap-2">Add to Google Calendar</button>
                <button onClick={handleSend} disabled={isSending} className="w-full bg-green-600 text-white font-semibold py-3 px-4 rounded-lg shadow-md hover:bg-green-700 disabled:bg-green-400 flex items-center justify-center gap-2">
                    {isSending ? <Loader color="white"/> : <>Send to {destination.type === 'trello' ? 'Trello' : 'Asana'}</>}
                </button>
            </div>
        </div>
    );
}


export default MainView;