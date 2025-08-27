import React, { useState, useEffect } from 'react';
import { useApp } from '../App';
import { supabase, updateProfile } from '../services/supabase';
import { Modal, Loader } from './common/ui';

interface SettingsProps {
    isOpen: boolean;
    onClose: () => void;
    onReconnect: (provider: 'trello' | 'asana') => void;
}

export const Settings: React.FC<SettingsProps> = ({ isOpen, onClose, onReconnect }) => {
    const { user, profile, setProfile } = useApp();
    const [syncProvider, setSyncProvider] = useState<'trello' | 'asana'>('trello');
    const [timezone, setTimezone] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    
    // Fix: Per coding guidelines, removed 'api' from modal state as API key management is removed.
    const [modal, setModal] = useState<'none' | 'password' | 'prompt'>('none');
    
    useEffect(() => {
        if (profile) {
            setSyncProvider(profile.sync_provider || 'trello');
            setTimezone(profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone);
        }
    }, [profile, isOpen]);

    const handleSave = async () => {
        if (!user || !profile) return;
        setIsSaving(true);
        const updates = {
            sync_provider: syncProvider,
            timezone: timezone,
        };
        const { data, error } = await updateProfile(user.id, updates);
        if (data) setProfile(data);
        // Maybe show a success message
        setIsSaving(false);
        onClose();
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        onClose();
    };

    const handleCustomPromptSave = async (newPrompt: string) => {
        if (!user) return;
        const { data } = await updateProfile(user.id, { custom_prompt_add_on: newPrompt });
        if (data) setProfile(data);
        setModal('none');
    };
    
    // Fix: Intl.supportedValuesOf can cause TS errors with older lib definitions. Cast to any to bypass.
    const timezones = (Intl as any).supportedValuesOf('timeZone');

    return (
        <>
            <div className={`fixed inset-0 bg-black bg-opacity-50 z-30 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={onClose}></div>
            <div className={`fixed top-0 right-0 h-full w-80 bg-white shadow-lg z-40 p-6 flex flex-col transition-transform ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold">Settings</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="flex-grow overflow-y-auto space-y-4">
                    <div className="space-y-4 border-t pt-4">
                        <h3 className="font-semibold">User Profile</h3>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Email</label>
                            <input type="email" value={user?.email || ''} readOnly className="w-full mt-1 px-3 py-2 bg-gray-100 border border-gray-300 rounded-md shadow-sm" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Time Zone</label>
                            <select value={timezone} onChange={e => setTimezone(e.target.value)} className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm">
                                {timezones.map(tz => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
                            </select>
                        </div>
                        <button onClick={() => setModal('password')} className="w-full text-sm bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200">Change Password</button>
                    </div>

                    <div className="space-y-4 border-t pt-4">
                        <h3 className="font-semibold">Sync Service</h3>
                        <select value={syncProvider} onChange={e => setSyncProvider(e.target.value as any)} className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm">
                            <option value="trello">Trello</option>
                            <option value="asana">Asana</option>
                        </select>
                        {syncProvider === 'trello' && (
                             <button onClick={() => onReconnect('trello')} className="w-full text-sm bg-blue-100 text-blue-700 font-semibold py-2 px-4 rounded-lg hover:bg-blue-200">Edit Trello Connection</button>
                        )}
                        {syncProvider === 'asana' && (
                             <button onClick={() => onReconnect('asana')} className="w-full text-sm bg-purple-100 text-purple-700 font-semibold py-2 px-4 rounded-lg hover:bg-purple-200">Edit Asana Connection</button>
                        )}
                    </div>

                    <div className="space-y-4 border-t pt-4">
                         <h3 className="font-semibold">AI Settings</h3>
                         {/* Fix: Per coding guidelines, removed UI for editing Gemini API key. */}
                         <button onClick={() => setModal('prompt')} className="w-full text-sm bg-gray-100 text-gray-700 font-semibold py-2 px-4 rounded-lg hover:bg-gray-200">Custom AI Instructions</button>
                    </div>
                </div>

                <div className="mt-auto space-y-4 pt-4 border-t">
                    <button onClick={handleSave} disabled={isSaving} className="w-full bg-indigo-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-indigo-700 disabled:bg-indigo-400 flex justify-center">{isSaving ? <Loader color="white"/> : "Save Settings"}</button>
                    <button onClick={handleLogout} className="w-full bg-red-500 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-red-600">Logout</button>
                </div>
            </div>
            
            {modal === 'password' && <PasswordChangeModal onClose={() => setModal('none')} />}
            {/* Fix: Per coding guidelines, removed ApiKeyModal. */}
            {modal === 'prompt' && <CustomPromptModal currentPrompt={profile?.custom_prompt_add_on || ''} onSave={handleCustomPromptSave} onClose={() => setModal('none')} />}
        </>
    );
};

// Modals defined as separate components for clarity

const PasswordChangeModal: React.FC<{onClose: () => void}> = ({onClose}) => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const handleSave = async () => {
        setError('');
        setMessage('');
        if (newPassword.length < 6) {
            setError('Password must be at least 6 characters.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        setLoading(true);
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
        if (updateError) {
            setError(updateError.message);
        } else {
            setMessage('Password updated successfully!');
            setTimeout(onClose, 2000);
        }
        setLoading(false);
    };

    return <Modal onClose={onClose} title="Change Password">
        {message && <p className="text-green-600 text-sm">{message}</p>}
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <input type="password" placeholder="New Password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
        <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className="w-full mt-1 px-3 py-2 border rounded-md" />
        <div className="flex justify-end gap-3">
            <button onClick={onClose} className="text-sm bg-gray-200 px-4 py-2 rounded-md">Cancel</button>
            <button onClick={handleSave} disabled={loading} className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-md flex items-center justify-center">{loading ? <Loader color="white"/> : "Save"}</button>
        </div>
    </Modal>;
};

// Fix: Per coding guidelines, removed ApiKeyModal.

const CustomPromptModal: React.FC<{currentPrompt: string, onClose: () => void, onSave: (prompt: string) => void}> = ({currentPrompt, onClose, onSave}) => {
    const [prompt, setPrompt] = useState(currentPrompt);
     return <Modal onClose={onClose} title="Custom AI Instructions">
        <p className="text-sm text-gray-600">Add instructions to be appended to every AI request to tailor its responses (e.g., "Always respond in French").</p>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} rows={6} className="w-full px-3 py-2 border rounded-md" />
        <div className="flex justify-end gap-3">
             <button onClick={onClose} className="text-sm bg-gray-200 px-4 py-2 rounded-md">Cancel</button>
             <button onClick={() => onSave(prompt)} className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-md">Save</button>
        </div>
    </Modal>;
};