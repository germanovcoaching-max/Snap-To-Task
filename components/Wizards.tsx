import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { updateProfile } from '../services/supabase';
import { getTrelloBoards, getTrelloLists, getAsanaWorkspaces, getAsanaProjects } from '../services/pm';
import { TrelloBoard, TrelloList, AsanaWorkspace, AsanaProject } from '../types';
import { Modal, Loader } from './common/ui';

interface WizardsProps {
    provider: 'trello' | 'asana';
    onClose: () => void;
}

export const Wizards: React.FC<WizardsProps> = ({ provider, onClose }) => {
    if (provider === 'trello') return <TrelloWizard onClose={onClose} />;
    if (provider === 'asana') return <AsanaWizard onClose={onClose} />;
    return null;
};

const TrelloWizard: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { user, profile, setProfile } = useApp();
    const [step, setStep] = useState(1);
    const [apiKey, setApiKey] = useState(profile?.trello_api_key || '');
    const [token, setToken] = useState(profile?.trello_api_token || '');
    const [boards, setBoards] = useState<TrelloBoard[]>([]);
    const [lists, setLists] = useState<TrelloList[]>([]);
    const [selectedBoard, setSelectedBoard] = useState('');
    const [selectedList, setSelectedList] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (step === 2 && apiKey && token) {
            const fetchBoards = async () => {
                setLoading(true);
                setError('');
                try {
                    const data = await getTrelloBoards(apiKey, token);
                    setBoards(data);
                } catch (e: any) {
                    setError(e.message);
                } finally {
                    setLoading(false);
                }
            };
            fetchBoards();
        }
    }, [step, apiKey, token]);

    useEffect(() => {
        if (step === 3 && selectedBoard) {
            const fetchLists = async () => {
                setLoading(true);
                setError('');
                try {
                    const data = await getTrelloLists(apiKey, token, selectedBoard);
                    setLists(data);
                } catch (e: any) {
                    setError(e.message);
                } finally {
                    setLoading(false);
                }
            };
            fetchLists();
        }
    }, [step, selectedBoard, apiKey, token]);

    const handleFinish = async () => {
        if (!user) return;
        setLoading(true);
        setError('');
        const boardName = boards.find(b => b.id === selectedBoard)?.name || '';
        const listName = lists.find(l => l.id === selectedList)?.name || '';
        
        const updates = {
            trello_api_key: apiKey,
            trello_api_token: token,
            trello_board_id: selectedBoard,
            trello_board_name: boardName,
            trello_list_id: selectedList,
            trello_list_name: listName,
            sync_provider: 'trello' as const,
        };
        const { data, error: updateError } = await updateProfile(user.id, updates);
        if (data) {
            setProfile(data);
            onClose();
        } else if (updateError) {
            setError((updateError as any).message || 'Failed to save Trello connection.');
        }
        setLoading(false);
    };

    const renderStep = () => {
        switch (step) {
            case 1:
                return (
                    <>
                        {error && <p className="text-red-500 text-sm">{error}</p>}
                        <div>
                            <label className="block text-sm font-medium">API Key</label>
                            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                            <a href="https://trello.com/app-key" target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">Get your API Key here.</a>
                        </div>
                        <div>
                            <label className="block text-sm font-medium">API Token</label>
                            <input type="password" value={token} onChange={e => setToken(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                        </div>
                        <div className="flex justify-end"><button onClick={() => setStep(2)} disabled={!apiKey || !token} className="text-sm bg-blue-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400">Next</button></div>
                    </>
                );
            case 2:
                return (
                    <>
                        <label className="block text-sm font-medium">Select a Board</label>
                        {loading ? <Loader /> :
                            <select value={selectedBoard} onChange={e => setSelectedBoard(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md">
                                <option value="">-- Select Board --</option>
                                {boards.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                            </select>
                        }
                        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                        <div className="flex justify-between">
                             <button onClick={() => setStep(1)} className="text-sm bg-gray-200 px-4 py-2 rounded-md">Back</button>
                             <button onClick={() => setStep(3)} disabled={!selectedBoard} className="text-sm bg-blue-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400">Next</button>
                        </div>
                    </>
                );
            case 3:
                return (
                    <>
                        <label className="block text-sm font-medium">Select a List</label>
                         {loading ? <Loader /> :
                            <select value={selectedList} onChange={e => setSelectedList(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md">
                                <option value="">-- Select List --</option>
                                {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                            </select>
                        }
                        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                        <div className="flex justify-between">
                             <button onClick={() => setStep(2)} className="text-sm bg-gray-200 px-4 py-2 rounded-md">Back</button>
                             <button onClick={handleFinish} disabled={!selectedList || loading} className="text-sm bg-green-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400 flex items-center justify-center">{loading ? <Loader color="white"/> : "Finish"}</button>
                        </div>
                    </>
                );
        }
    };
    return <Modal onClose={onClose} title={`Trello Setup (Step ${step})`}>{renderStep()}</Modal>;
};

const AsanaWizard: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { user, profile, setProfile } = useApp();
    const [step, setStep] = useState(1);
    const [pat, setPat] = useState(profile?.asana_pat || '');
    const [workspaces, setWorkspaces] = useState<AsanaWorkspace[]>([]);
    const [projects, setProjects] = useState<AsanaProject[]>([]);
    const [selectedWorkspace, setSelectedWorkspace] = useState('');
    const [selectedProject, setSelectedProject] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

     useEffect(() => {
        if (step === 2 && pat) {
            const fetchWorkspaces = async () => {
                setLoading(true);
                setError('');
                try {
                    const data = await getAsanaWorkspaces(pat);
                    setWorkspaces(data);
                } catch (e: any) {
                    setError(e.message);
                } finally {
                    setLoading(false);
                }
            };
            fetchWorkspaces();
        }
    }, [step, pat]);

    useEffect(() => {
        if (step === 3 && selectedWorkspace) {
            const fetchProjects = async () => {
                setLoading(true);
                setError('');
                try {
                    const data = await getAsanaProjects(pat, selectedWorkspace);
                    setProjects(data);
                } catch (e: any) {
                    setError(e.message);
                } finally {
                    setLoading(false);
                }
            };
            fetchProjects();
        }
    }, [step, selectedWorkspace, pat]);

    const handleFinish = async () => {
        if (!user) return;
        setLoading(true);
        setError('');
        const workspaceName = workspaces.find(w => w.gid === selectedWorkspace)?.name || '';
        const projectName = projects.find(p => p.gid === selectedProject)?.name || '';

        const updates = {
            asana_pat: pat,
            asana_workspace_gid: selectedWorkspace,
            asana_workspace_name: workspaceName,
            asana_project_gid: selectedProject,
            asana_project_name: projectName,
            sync_provider: 'asana' as const,
        };
        const { data, error: updateError } = await updateProfile(user.id, updates);
        if (data) {
            setProfile(data);
            onClose();
        } else if (updateError) {
            setError((updateError as any).message || 'Failed to save Asana connection.');
        }
        setLoading(false);
    };


    const renderStep = () => {
        switch (step) {
            case 1:
                 return (
                    <>
                        {error && <p className="text-red-500 text-sm">{error}</p>}
                        <div>
                            <label className="block text-sm font-medium">Personal Access Token (PAT)</label>
                            <input type="password" value={pat} onChange={e => setPat(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
                            <a href="https://app.asana.com/0/my-apps" target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">Get your PAT from the Developer Console.</a>
                        </div>
                        <div className="flex justify-end"><button onClick={() => setStep(2)} disabled={!pat} className="text-sm bg-purple-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400">Next</button></div>
                    </>
                );
             case 2:
                return (
                    <>
                        <label className="block text-sm font-medium">Select a Workspace</label>
                        {loading ? <Loader /> :
                            <select value={selectedWorkspace} onChange={e => setSelectedWorkspace(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md">
                                <option value="">-- Select Workspace --</option>
                                {workspaces.map(w => <option key={w.gid} value={w.gid}>{w.name}</option>)}
                            </select>
                        }
                        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                        <div className="flex justify-between">
                             <button onClick={() => setStep(1)} className="text-sm bg-gray-200 px-4 py-2 rounded-md">Back</button>
                             <button onClick={() => setStep(3)} disabled={!selectedWorkspace} className="text-sm bg-purple-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400">Next</button>
                        </div>
                    </>
                );
            case 3:
                return (
                    <>
                        <label className="block text-sm font-medium">Select a Project</label>
                         {loading ? <Loader /> :
                            <select value={selectedProject} onChange={e => setSelectedProject(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md">
                                <option value="">-- Select Project --</option>
                                {projects.map(p => <option key={p.gid} value={p.gid}>{p.name}</option>)}
                            </select>
                        }
                        {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
                        <div className="flex justify-between">
                             <button onClick={() => setStep(2)} className="text-sm bg-gray-200 px-4 py-2 rounded-md">Back</button>
                             <button onClick={handleFinish} disabled={!selectedProject || loading} className="text-sm bg-green-600 text-white px-4 py-2 rounded-md disabled:bg-gray-400 flex items-center justify-center">{loading ? <Loader color="white"/> : "Finish"}</button>
                        </div>
                    </>
                );
        }
    };
    return <Modal onClose={onClose} title={`Asana Setup (Step ${step})`}>{renderStep()}</Modal>;
};