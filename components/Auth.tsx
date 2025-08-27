import React, { useState } from 'react';
import { supabase } from '../services/supabase';
import { Loader } from './common/ui';

const EyeIcon: React.FC<{isOpen: boolean}> = ({isOpen}) => (
    <svg className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        {isOpen ? (
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7 .946-3.112 3.586-5.41 6.834-6.166m11.414 0A10.03 10.03 0 0121.542 12c-1.274 4.057-5.064 7-9.542 7a10.03 10.03 0 01-2.42-.334M4.5 4.5l15 15" />
        ) : (
            <>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </>
        )}
    </svg>
);


const Auth: React.FC = () => {
    const [isSignUp, setIsSignUp] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage('');
        setError('');

        try {
            if (isSignUp) {
                const { error } = await supabase.auth.signUp({ email, password });
                if (error) throw error;
                setMessage('Please check your email to verify your account!');
            } else {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                // successful sign-in will be handled by onAuthStateChange in App.tsx
            }
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordReset = async () => {
        if (!email) {
            setError('Please enter your email address to reset your password.');
            return;
        }
        setLoading(true);
        setError('');
        setMessage('');
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: window.location.origin,
            });
            if (error) throw error;
            setMessage('Password reset link sent! Please check your email.');
        } catch (err: any) {
            setError(err.message || 'Failed to send reset link.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-gray-100" style={{backgroundImage: 'radial-gradient(circle at top, #e0f2fe, #f1f5f9)'}}>
            <div className="max-w-md w-full bg-white/80 backdrop-blur-lg p-8 rounded-2xl shadow-xl space-y-6 border border-slate-200/80">
                <div className="text-center">
                    <h2 className="text-3xl font-bold text-slate-800">{isSignUp ? 'Create an Account' : 'Welcome Back'}</h2>
                    <p className="text-slate-500 mt-2">{isSignUp ? 'Start syncing your tasks today.' : 'Sign in to continue.'}</p>
                </div>
                
                {message && <div className="text-center p-3 text-sm rounded-lg bg-green-100 text-green-800 border border-green-200">{message}</div>}
                {error && <div className="text-center p-3 text-sm rounded-lg bg-red-100 text-red-800 border border-red-200">{error}</div>}
                
                <form onSubmit={handleAuth} className="space-y-6">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-slate-700">Email Address</label>
                        <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 w-full px-4 py-3 bg-white/50 border border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow" placeholder="you@example.com" />
                    </div>
                    <div className="relative">
                        <label htmlFor="password" className="block text-sm font-medium text-slate-700">Password</label>
                        <input type={showPassword ? 'text' : 'password'} id="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1 w-full px-4 py-3 bg-white/50 border border-slate-300 rounded-lg shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-shadow" placeholder="••••••••" />
                            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 top-6 pr-3 flex items-center text-sm leading-5">
                            <EyeIcon isOpen={showPassword} />
                        </button>
                    </div>
                    {!isSignUp && <div className="text-right"><button type="button" onClick={handlePasswordReset} className="text-sm font-medium text-blue-600 hover:underline">Forgot Password?</button></div>}
                    
                    <div className="pt-2">
                        <button type="submit" disabled={loading} className="w-full flex justify-center bg-gradient-to-r from-blue-600 to-sky-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-60 disabled:transform-none">
                            {loading ? <Loader color="white" /> : (isSignUp ? 'Create Account' : 'Sign In')}
                        </button>
                    </div>
                </form>
                
                <p className="text-center text-sm text-slate-600">
                    {isSignUp ? 'Already have an account? ' : "Don't have an account? "}
                    <button onClick={() => setIsSignUp(!isSignUp)} className="font-semibold text-blue-600 hover:underline">
                         {isSignUp ? 'Sign In' : "Sign Up"}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default Auth;