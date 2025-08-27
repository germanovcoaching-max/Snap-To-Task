import React, { ReactNode } from 'react';

export const Loader: React.FC<{ color?: 'white' | 'slate' }> = ({ color = 'slate' }) => {
    const loaderColor = color === 'white' ? 'text-white' : 'text-slate-800';
    return (
        <svg
            className={`animate-spin h-5 w-5 ${loaderColor}`}
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
        >
            <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
            ></circle>
            <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
        </svg>
    );
};


interface ModalProps {
    children: ReactNode;
    onClose: () => void;
    title: string;
}

export const Modal: React.FC<ModalProps> = ({ children, onClose, title }) => {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-60 backdrop-blur-sm animate-fade-in"
            aria-labelledby="modal-title"
            role="dialog"
            aria-modal="true"
        >
            <div className="fixed inset-0" aria-hidden="true" onClick={onClose}></div>
            
            <div className="relative bg-white w-full max-w-lg p-6 rounded-2xl shadow-xl space-y-4 transform transition-all animate-slide-up">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200">
                    <h3 id="modal-title" className="text-xl font-semibold text-slate-800">{title}</h3>
                    <button 
                        onClick={onClose}
                        className="p-1 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        aria-label="Close modal"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div className="space-y-4 pt-2">
                    {children}
                </div>
            </div>
            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
                .animate-slide-up { animation: slideUp 0.3s ease-out forwards; }
            `}</style>
        </div>
    );
};