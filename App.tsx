import React, { useState, useEffect, createContext, useContext } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase, getProfile } from './services/supabase';
import { UserProfile, AppContextType, WizardStatus } from './types';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import MainView from './components/MainView';
import { Wizards } from './components/Wizards';
import { Loader } from './components/common/ui';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [wizardStatus, setWizardStatus] = useState<WizardStatus>('closed');

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setIsLoading(true);
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        const userProfile = await getProfile(session.user);
        setProfile(userProfile);
      } else {
        setProfile(null);
        setShowAuth(false); // Reset to landing if logged out
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleGetStarted = () => {
    setShowAuth(true);
  };

  const isConnected = profile?.trello_api_key || profile?.asana_pat;

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <Loader />
        </div>
      );
    }

    if (!session || !profile) {
      return showAuth ? <Auth /> : <LandingPage onGetStarted={handleGetStarted} />;
    }
    
    if (!isConnected) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4" style={{backgroundImage: 'radial-gradient(circle at top right, #e0f2fe, #f1f5f9)'}}>
                <main className="bg-white/80 backdrop-blur-lg p-8 sm:p-10 rounded-2xl shadow-xl space-y-8 text-center max-w-xl w-full border border-slate-200/80 transform transition-all duration-300 hover:shadow-2xl">
                     <div className="flex justify-center items-center">
                        <svg className="w-16 h-16 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                     </div>
                     <h2 className="text-3xl font-bold text-slate-800">Connect Your Account</h2>
                     <p className="text-slate-600 max-w-md mx-auto">To get started, please connect your preferred project management tool. This allows TaskSync AI to send your generated tasks directly to your workflow.</p>
                     <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                        <button onClick={() => setWizardStatus('trello')} className="flex-1 bg-gradient-to-r from-blue-500 to-sky-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300">
                            Connect to Trello
                        </button>
                        <button onClick={() => setWizardStatus('asana')} className="flex-1 bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300">
                            Connect to Asana
                        </button>
                     </div>
                </main>
            </div>
        )
    }

    return <MainView onOpenWizard={setWizardStatus} />;
  };

  return (
    <AppContext.Provider value={{ session, user, profile, setProfile, isLoading }}>
      {renderContent()}
      {wizardStatus !== 'closed' && (
        <Wizards
          provider={wizardStatus}
          onClose={() => setWizardStatus('closed')}
        />
      )}
    </AppContext.Provider>
  );
};

export default App;