import React, { useState, useEffect } from 'react';
import { generateCalendarEventFromText } from '../services/gemini';
import { CalendarEventData } from '../types';
import { Loader } from './common/ui';


interface LandingPageProps {
  onGetStarted: () => void;
}

const FeatureCard: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
    <div className="bg-white p-8 rounded-2xl shadow-lg border border-slate-200/50 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
        <div className="flex items-center justify-center h-12 w-12 rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 text-white mb-5 shadow-md">
            {icon}
        </div>
        <h4 className="text-xl font-bold mb-2 text-slate-800">{title}</h4>
        <p className="text-slate-600">{children}</p>
    </div>
);


const HowItWorksStep: React.FC<{ icon: React.ReactNode; title: string; step: number; children: React.ReactNode }> = ({ icon, title, step, children }) => (
     <div className="bg-white p-8 rounded-2xl shadow-lg text-center h-full border border-slate-200/50 transform hover:-translate-y-2 transition-transform duration-300">
        <div className="relative flex items-center justify-center">
            <div className="absolute -top-12 flex items-center justify-center h-16 w-16 rounded-full bg-slate-800 text-white font-bold text-2xl border-4 border-white shadow-lg">
                {step}
            </div>
        </div>
        <div className="mt-8">
            <div className="flex items-center justify-center h-16 w-16 mx-auto mb-4 rounded-xl bg-gradient-to-br from-sky-400 to-blue-500 text-white shadow-md">{icon}</div>
            <h4 className="text-xl font-bold mb-2 text-slate-800">{title}</h4>
            <p className="text-slate-600">{children}</p>
        </div>
    </div>
);

const CalendarDemo: React.FC = () => {
    const [text, setText] = useState('');
    const [event, setEvent] = useState<CalendarEventData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!text.trim()) return;
        setIsLoading(true);
        setError('');
        setEvent(null);
        try {
            const result = await generateCalendarEventFromText(text);
            if (!result.title || !result.startTime) {
                throw new Error("Couldn't generate a valid event. Please try a different phrasing.");
            }
            setEvent(result);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleAddToCalendar = () => {
        if(!event) return;
        const format = (d: Date) => d.toISOString().replace(/[-:.]/g, '').slice(0, 15) + 'Z';
        let url = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}`;
        if (event.startTime) {
            const startDate = new Date(event.startTime);
            const endDate = event.endTime ? new Date(event.endTime) : new Date(startDate.getTime() + 3600000);
            url += `&dates=${format(startDate)}/${format(endDate)}`;
        }
        url += `&details=${encodeURIComponent(event.description)}`;
        window.open(url, '_blank');
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return 'Date not specified';
        return new Date(dateString).toLocaleString(undefined, {
            dateStyle: 'full',
            timeStyle: 'short',
        });
    };

    return (
         <div className="bg-white/60 backdrop-blur-xl rounded-2xl p-6 sm:p-8 shadow-2xl border border-slate-200/60 w-full max-w-2xl mx-auto">
            <h3 className="text-2xl font-bold text-slate-800 mb-2 text-center">See The Magic Live</h3>
            <p className="text-center text-slate-600 mb-6">Type a phrase like <code className="bg-slate-200/50 text-slate-700 px-2 py-1 rounded-md text-sm">"Design sync tomorrow at 2pm"</code> and watch it become a calendar event.</p>
            <form onSubmit={handleSubmit}>
                <div className="flex flex-col sm:flex-row gap-3">
                    <input 
                        type="text" 
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="e.g., Team lunch meeting next Friday at 1pm" 
                        className="flex-grow w-full px-4 py-3 bg-white/70 border border-slate-300 rounded-xl shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow"
                        aria-label="Event description"
                    />
                    <button type="submit" disabled={isLoading} className="flex justify-center items-center bg-gradient-to-r from-slate-800 to-slate-900 text-white font-semibold py-3 px-8 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-60 disabled:transform-none">
                        {isLoading ? <Loader color="white" /> : "Generate"}
                    </button>
                </div>
            </form>
            {error && <p className="text-red-600 text-center mt-4 text-sm font-medium">{error}</p>}
            {event && (
                 <div className="mt-6 bg-slate-50 p-5 rounded-xl border border-slate-200 animate-fade-in">
                    <p className="font-bold text-lg text-slate-800">{event.title}</p>
                    <p className="text-md text-slate-600 mb-2">{formatDate(event.startTime)}</p>
                    {event.description && <p className="text-sm text-slate-500 mt-1 italic border-l-2 border-slate-300 pl-3">"{event.description}"</p>}
                    <button onClick={handleAddToCalendar} className="w-full mt-4 bg-gradient-to-r from-blue-600 to-sky-500 text-white font-semibold py-2.5 px-4 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                        Add to Google Calendar
                    </button>
                </div>
            )}
            <style>{`.animate-fade-in { animation: fadeIn 0.5s ease-in-out; } @keyframes fadeIn { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }`}</style>
        </div>
    );
}

const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 10);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="bg-slate-50">
            <header className={`fixed w-full z-20 top-0 transition-all duration-300 ${isScrolled ? 'bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-200/80' : 'bg-transparent'}`}>
                <nav className="container mx-auto px-6 py-4">
                    <div className="flex justify-between items-center">
                        <a href="#" className="text-2xl font-bold text-slate-800">
                           TaskSync AI
                        </a>
                        <div className="hidden md:flex items-center space-x-8">
                            <a href="#features" className="text-slate-600 hover:text-blue-600 transition-colors font-medium">Features</a>
                            <a href="#how-it-works" className="text-slate-600 hover:text-blue-600 transition-colors font-medium">How It Works</a>
                            <button onClick={onGetStarted} className="bg-gradient-to-r from-blue-600 to-sky-500 text-white font-semibold py-2.5 px-6 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300">Get Started Free</button>
                        </div>
                        <div className="md:hidden">
                            <button onClick={onGetStarted} className="bg-gradient-to-r from-blue-600 to-sky-500 text-white font-semibold py-2 px-5 rounded-lg">Start</button>
                        </div>
                    </div>
                </nav>
            </header>

            <main>
                <section style={{backgroundImage: 'radial-gradient(circle at top, #e0f2fe, #f8fafc)'}} className="pt-40 pb-24 flex items-center min-h-screen">
                    <div className="container mx-auto px-6 text-center">
                        <h1 className="text-5xl md:text-7xl font-extrabold text-slate-900 mb-6 leading-tight tracking-tight">From Idea to Action, Instantly.</h1>
                        <p className="text-slate-600 text-lg md:text-xl mb-12 max-w-3xl mx-auto">Snap a photo of a whiteboard, paste a note, or type an idea. Our AI instantly turns it into an organized task in Trello or Asana.</p>
                        <CalendarDemo />
                         <p className="text-center mt-10 text-slate-500">
                            Ready to streamline your workflow?
                            <button onClick={onGetStarted} className="ml-2 font-semibold text-blue-600 hover:underline">Create an account and connect your tools</button>
                        </p>
                    </div>
                </section>

                <section id="features" className="bg-white py-28">
                    <div className="container mx-auto px-6">
                        <div className="text-center max-w-2xl mx-auto mb-16">
                            <h2 className="text-4xl font-extrabold text-slate-900 mb-4">A Smarter Way to Manage Tasks</h2>
                            <p className="text-slate-600 text-lg">TaskSync AI is packed with features to supercharge your productivity.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                           <FeatureCard title="Smart OCR & Task Parsing" icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>}>
                                Our AI accurately extracts text from any image and intelligently identifies actionable tasks, descriptions, and due dates.
                           </FeatureCard>
                           <FeatureCard title="AI-Powered Subtasks" icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>}>
                                Automatically break down complex tasks into manageable subtasks, creating a complete checklist in your project management tool.
                           </FeatureCard>
                           <FeatureCard title="Intelligent Tagging" icon={<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-5 5a2 2 0 01-2.828 0l-7-7A2 2 0 013 8V5a2 2 0 012-2z" /></svg>}>
                                Get smart tag suggestions based on the task's content, helping you keep your projects perfectly organized.
                           </FeatureCard>
                        </div>
                    </div>
                </section>

                <section id="how-it-works" className="bg-slate-50 py-28">
                    <div className="container mx-auto px-6">
                        <div className="text-center max-w-2xl mx-auto mb-20">
                            <h2 className="text-4xl font-extrabold text-slate-900 mb-4">Three Simple Steps</h2>
                            <p className="text-slate-600 text-lg">Go from a fleeting thought to a fully synced task in under a minute.</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 pt-10">
                             <HowItWorksStep step={1} title="1. Capture or Upload" icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>}>
                                Use your camera, upload an image, or just type. Whiteboards, sticky notes, or book pages work perfectly.
                             </HowItWorksStep>
                            <HowItWorksStep step={2} title="2. AI Analysis" icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.373 3.373 0 0014 18.467V19a2 2 0 11-4 0v-.533c0-.896-.316-1.742-.878-2.387l-.548-.547z"></path></svg>}>
                                Our powerful AI reads the content, identifies the key task, and drafts a title, description, and even a due date.
                             </HowItWorksStep>
                             <HowItWorksStep step={3} title="3. Sync to Your Tools" icon={<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>}>
                                Review the AI-generated task, make any edits, and send it directly to your Trello or Asana project with one click.
                             </HowItWorksStep>
                        </div>
                    </div>
                </section>
            </main>
            
            <footer className="bg-slate-900 text-white">
                <div className="container mx-auto px-6 py-8">
                    <div className="text-center text-slate-400">
                        <p>&copy; {new Date().getFullYear()} TaskSync AI. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default LandingPage;